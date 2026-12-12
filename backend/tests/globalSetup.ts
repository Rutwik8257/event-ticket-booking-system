import { MongoBinary } from "mongodb-memory-server-core";

process.env.MONGOMS_MD5_CHECK = "0";

export default async function globalSetup() {
  await MongoBinary.getPath({ version: "7.0.14" });
}
