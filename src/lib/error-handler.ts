import { auth } from './firebase';
import { FirestoreErrorInfo } from '../types';

export function handleFirestoreError(error: any, operationType: FirestoreErrorInfo['operationType'], path: string | null) {
  let userMessage = 'An unexpected error occurred. Please try again.';
  
  if (error?.code === 'permission-denied') {
    userMessage = 'Permission denied. You may not have the required role or authentication to perform this action.';
    if (path?.startsWith('foods') && operationType === 'write') {
      userMessage = 'Only verified donors can create or modify food listings.';
    } else if (path?.startsWith('reservations') && operationType === 'write') {
      userMessage = 'Only receivers can create reservations, and you cannot exceed your active reservation limit.';
    }
  } else if (error?.code === 'unavailable') {
    userMessage = 'The service is currently unavailable. Please check your internet connection.';
  } else if (error?.code === 'not-found') {
    userMessage = 'The requested resource was not found.';
  } else if (error?.code === 'resource-exhausted') {
    userMessage = 'System quota exceeded. Please try again later.';
  } else if (
    error?.code === 'auth/unauthorized-domain' || 
    error?.message?.includes('unauthorized-domain') ||
    String(error).includes('unauthorized-domain')
  ) {
    userMessage = 'Trust issue: This website address is not added to your Firebase "Authorized domains". Please go to Firebase Console > Authentication > Settings > Authorized domains and add the current domain.';
  }

  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
    operationType,
    path,
    userMessage // Pass this through if we want to use it
  };
  
  console.error('Firestore Error: ', JSON.stringify(errInfo, null, 2));
  
  // Custom error that carries the user message
  const customError = new Error(userMessage);
  (customError as any).details = errInfo;
  throw customError;
}
