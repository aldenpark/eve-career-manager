import { initializeApp } from 'firebase/app'

// Firebase web configuration contains public project identifiers, not credentials.
// Keep privileged Google/EVE tokens out of this module and out of the browser.
export const firebaseApp = initializeApp({
  apiKey: 'AIzaSyCpW5ScqoVa81Zt3lsm6oTNhwA3aqqj67E',
  authDomain: 'eve-career-manager.firebaseapp.com',
  projectId: 'eve-career-manager',
  storageBucket: 'eve-career-manager.firebasestorage.app',
  messagingSenderId: '1005848150522',
  appId: '1:1005848150522:web:4082a543b7366b0801e443',
})
