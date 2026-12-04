/*
 * Container health check, which also performs the one-time setup: it initiates the replica set and
 * creates the database user from MONGO_USER and MONGO_PASSWORD. Both steps use MongoDB's
 * "localhost exception", which only works from inside the container while no user exists.
 */
const user = process.env.MONGO_USER;
const password = process.env.MONGO_PASSWORD;
const host = 'mongodb://127.0.0.1:27017/admin?directConnection=true&serverSelectionTimeoutMS=3000';

function isReady() {
  try {
    const signedIn = new Mongo(host.replace('mongodb://', `mongodb://${encodeURIComponent(user)}:${encodeURIComponent(password)}@`));
    return signedIn.getDB('admin').runCommand({ hello: 1 }).isWritablePrimary === true;
  } catch (error) {
    return false;
  }
}

if (isReady()) quit(0);

const admin = new Mongo(host).getDB('admin');
try {
  admin.runCommand({ replSetInitiate: { _id: 'rs0', members: [{ _id: 0, host: 'mongo:27017' }] } });
} catch (error) {
  /* Already initiated. */
}
for (let attempt = 0; attempt < 20 && !admin.runCommand({ hello: 1 }).isWritablePrimary; attempt += 1) sleep(500);
try {
  admin.createUser({ user, pwd: password, roles: ['root'] });
} catch (error) {
  /* The user exists already, or the node is not primary yet: the next check tries again. */
}
quit(isReady() ? 0 : 1);
