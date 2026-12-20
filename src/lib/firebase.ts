import {getApps, initializeApp} from 'firebase/app';
import {getFirestore} from 'firebase/firestore';

// Firebase web configuration provided by the project owner.
export const firebaseConfig = {
  apiKey: 'AIzaSyArXS8lL5uxsLjK1VleHzl2UiuArKZRHGI',
  authDomain: 'project-aaab9.firebaseapp.com',
  projectId: 'project-aaab9',
  storageBucket: 'project-aaab9.firebasestorage.app',
  messagingSenderId: '1026883179978',
  appId: '1:1026883179978:web:648721c5ce9c9fefe3ab33',
};

export const firebaseApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
export const db = getFirestore(firebaseApp);
