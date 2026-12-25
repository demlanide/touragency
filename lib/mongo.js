import { MongoClient } from 'mongodb';

// One client for the whole process. A failed connection is forgotten, so the next request tries again.
let clientPromise;

export function getClient() {
  const uri = process.env.MONGODB_URI;
  if (!uri) return Promise.reject(new Error('MONGODB_URI is not set'));
  clientPromise ||= new MongoClient(uri, { serverSelectionTimeoutMS: 8000 }).connect().catch((err) => {
    clientPromise = undefined;
    throw err;
  });
  return clientPromise;
}

const db = async () => (await getClient()).db(process.env.MONGODB_DB || 'centralasia');
export const getLeadsCollection = async () => (await db()).collection('leads');
export const getInterestCollection = async () => (await db()).collection('interest');
