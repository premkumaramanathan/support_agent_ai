import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyAwI1pP0JdXBe1Y3LT_P0_oNHq_EkXjWiw",
  authDomain: "inspired-bastion-hn50x.firebaseapp.com",
  projectId: "inspired-bastion-hn50x",
  storageBucket: "inspired-bastion-hn50x.firebasestorage.app",
  messagingSenderId: "676380446004",
  appId: "1:676380446004:web:153b8b9080a9f130ad2961"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();
