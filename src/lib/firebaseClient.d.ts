export interface FirebaseApp {
  readonly name: string;
  readonly options: Record<string, unknown>;
}

export interface UserInfo {
  readonly providerId: string;
  readonly displayName: string | null;
  readonly email: string | null;
  readonly photoURL: string | null;
  readonly uid: string;
}

export interface User extends UserInfo {
  readonly emailVerified: boolean;
  readonly isAnonymous: boolean;
  readonly tenantId: string | null;
  readonly providerData: UserInfo[];
  getIdToken(forceRefresh?: boolean): Promise<string>;
}

export interface Auth {
  readonly currentUser: User | null;
}

export class GoogleAuthProvider {}

export function initializeApp(options: Record<string, unknown>, name?: string): FirebaseApp;
export function getAuth(app?: FirebaseApp): Auth;
export function onAuthStateChanged(
  auth: Auth,
  nextOrObserver: (user: User | null) => void,
): () => void;
export function signInWithPopup(auth: Auth, provider: unknown): Promise<{ user: User }>;
export function signInWithRedirect(auth: Auth, provider: unknown): Promise<void>;
export function signOut(auth: Auth): Promise<void>;

export interface Firestore {
  readonly type: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type DocumentData = Record<string, any>;

export interface DocumentReference<T = DocumentData> {
  readonly id: string;
  readonly path: string;
  readonly type: 'document';
  readonly __data?: T;
}

export interface CollectionReference<T = DocumentData> {
  readonly id: string;
  readonly path: string;
  readonly type: 'collection';
  readonly __data?: T;
}

export interface Query<T = DocumentData> {
  readonly type: 'query' | 'collection';
  readonly __data?: T;
}

export interface DocumentSnapshot<T = DocumentData> {
  readonly id: string;
  readonly ref: DocumentReference<T>;
  exists(): boolean;
  data(): T | undefined;
}

export interface QueryDocumentSnapshot<T = DocumentData> extends DocumentSnapshot<T> {
  data(): T;
}

export interface QuerySnapshot<T = DocumentData> {
  readonly docs: Array<QueryDocumentSnapshot<T>>;
  readonly empty: boolean;
  readonly size: number;
  forEach(callback: (result: QueryDocumentSnapshot<T>) => void): void;
}

export interface WriteBatch {
  set(docRef: DocumentReference, data: DocumentData, options?: { merge?: boolean }): WriteBatch;
  update(docRef: DocumentReference, data: DocumentData): WriteBatch;
  delete(docRef: DocumentReference): WriteBatch;
  commit(): Promise<void>;
}

export function getFirestore(app?: FirebaseApp, databaseId?: string): Firestore;
export function doc(
  firestoreOrRef: Firestore | CollectionReference | DocumentReference,
  path?: string,
  ...pathSegments: string[]
): DocumentReference;
export function collection(
  firestoreOrRef: Firestore | DocumentReference,
  path: string,
  ...pathSegments: string[]
): CollectionReference;
export function query(
  query: Query | CollectionReference,
  ...queryConstraints: unknown[]
): Query;
export function where(fieldPath: string, opStr: string, value: unknown): unknown;
export function limit(limitCount: number): unknown;
export function getDoc(reference: DocumentReference): Promise<DocumentSnapshot>;
export function getDocFromServer(reference: DocumentReference): Promise<DocumentSnapshot>;
export function getDocs(query: Query | CollectionReference): Promise<QuerySnapshot>;
export function addDoc(
  reference: CollectionReference,
  data: DocumentData,
): Promise<DocumentReference>;
export function setDoc(
  reference: DocumentReference,
  data: DocumentData,
  options?: { merge?: boolean },
): Promise<void>;
export function updateDoc(
  reference: DocumentReference,
  data: DocumentData,
): Promise<void>;
export function deleteDoc(reference: DocumentReference): Promise<void>;
export function writeBatch(firestore: Firestore): WriteBatch;
export function serverTimestamp(): unknown;
export function onSnapshot(
  reference: DocumentReference,
  onNext: (snapshot: DocumentSnapshot) => void,
  onError?: (error: Error) => void,
): () => void;
export function onSnapshot(
  query: Query | CollectionReference,
  onNext: (snapshot: QuerySnapshot) => void,
  onError?: (error: Error) => void,
): () => void;
