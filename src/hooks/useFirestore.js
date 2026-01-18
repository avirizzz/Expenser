import { useState, useEffect } from 'react';
import { db } from '../firebase';
import {
    collection,
    onSnapshot,
    addDoc,
    deleteDoc,
    doc,
    query,
    where,
    updateDoc,
    orderBy
} from 'firebase/firestore';

export const useCollection = (collectionName, user, _orderBy = null) => {
    const [documents, setDocuments] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) {
            setDocuments([]);
            setLoading(false);
            return;
        }

        let ref = collection(db, `users/${user.uid}/${collectionName}`);

        // Simple query builder
        const constraints = [];
        if (_orderBy) {
            constraints.push(orderBy(..._orderBy));
        }

        const q = query(ref, ...constraints);

        const unsubscribe = onSnapshot(q, (snapshot) => {
            let results = [];
            snapshot.docs.forEach(doc => {
                results.push({ ...doc.data(), id: doc.id });
            });
            setDocuments(results);
            setLoading(false);
        }, (error) => {
            console.error(error);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [collectionName, user, _orderBy]);

    return { documents, loading };
};

export const useFirestore = (collectionName) => {
    const [loading, setLoading] = useState(false);

    const addDocument = async (user, data) => {
        setLoading(true);
        try {
            const ref = collection(db, `users/${user.uid}/${collectionName}`);
            const docRef = await addDoc(ref, { ...data, createdAt: new Date() });
            setLoading(false);
            return docRef;
        } catch (error) {
            setLoading(false);
            throw error;
        }
    };

    const deleteDocument = async (user, id) => {
        setLoading(true);
        try {
            const ref = doc(db, `users/${user.uid}/${collectionName}`, id);
            await deleteDoc(ref);
            setLoading(false);
        } catch (error) {
            setLoading(false);
            throw error;
        }
    };

    const updateDocument = async (user, id, updates) => {
        setLoading(true);
        try {
            const ref = doc(db, `users/${user.uid}/${collectionName}`, id);
            await updateDoc(ref, updates);
            setLoading(false);
        } catch (error) {
            setLoading(false);
            throw error;
        }
    };

    return { addDocument, deleteDocument, updateDocument, loading };
};
