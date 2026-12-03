import { ObjectId } from "mongodb";
import { db } from "../src/config/db.ts";

const id = new ObjectId("6b118cef3ed5c8c352fea588");
const user = await db.collection("user").updateOne(
  { _id: id },
  { $set: { role: "admin", emailVerified: true, updatedAt: new Date() } },
);
const found = await db.collection("user").findOne(
  { _id: id },
  { projection: { email: 1, role: 1, emailVerified: 1 } },
);

console.log(JSON.stringify({ modified: user.modifiedCount, found }, null, 2));
await db.client.close();
