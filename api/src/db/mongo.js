import { MongoClient } from 'mongodb';
import { config } from '../config.js';

// En enda klient för hela API:et. Drivern håller själv en pool med anslutningar.
// Databasnamnet (utpost) står i adressen. Svarar inte Mongo ger vi upp efter 3 s i stället för 30.
export const mongo = new MongoClient(config.mongoUrl, { serverSelectionTimeoutMS: 3000 });
export const mongoDb = () => mongo.db();

// En tur blir ett dokument med mätpunkterna inbäddade. Se docs/decisions/databas.md.
export const toursCollection = () => mongoDb().collection('tours');
