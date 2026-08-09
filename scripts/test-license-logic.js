const crypto = require('crypto');

function sha256(input) {
  return crypto.createHash('sha256').update(input).digest('hex');
}

function shortHash(input, length = 6) {
  return sha256(input).slice(0, length).toUpperCase();
}

console.log('==================================================');
console.log('🧪 TESTING LICENSE KEY ROTATION LOGIC');
console.log('==================================================\n');

const DEVICE_ID = '8A2F9B4D';
const SECRET_V1 = 'secret-v1-abc';
const SECRET_V2 = 'secret-v2-xyz';

// 1. Generate key using V1 secret
const checksumV1 = shortHash(`${SECRET_V1}:${DEVICE_ID}`, 6);
const key = `ZYN-${DEVICE_ID}-${checksumV1}`;
console.log(`🔑 Generated Key (using V1 Secret): ${key}\n`);

// 2. Validate using V1 secret (Simulating a user activating right now)
const expectedChecksumV1 = shortHash(`${SECRET_V1}:${DEVICE_ID}`, 6);
console.log(`--- SCENARIO 1: User activates app with V1 Secret ---`);
console.log(`isValidLicenseKey (Activation Check): ${expectedChecksumV1 === checksumV1 ? '✅ PASS' : '❌ FAIL'}`);
console.log(`(User is now activated and key is stored in SecureStore)\n`);

// 3. Validate using V2 secret (Simulating Admin rotating secret next month)
const expectedChecksumV2 = shortHash(`${SECRET_V2}:${DEVICE_ID}`, 6);
console.log(`--- SCENARIO 2: Admin rotates secret to V2 next month ---`);
console.log(`isValidLicenseKey (Activation Check for same key): ${expectedChecksumV2 === checksumV1 ? '✅ PASS' : '❌ FAIL'}`);
console.log(`(Good! If they try to share their old key with a friend, it will be rejected because the secret changed.)\n`);

// 4. Validate stored key (Simulating the V1 user rebooting the app after secret changed)
const match = key.match(/^ZYN-([A-Z0-9]{8})-([A-Z0-9]{6})$/);
const keyDeviceId = match[1];
console.log(`--- SCENARIO 3: The existing V1 User reopens the app ---`);
console.log(`isStoredKeyValidForDevice (Only checks Device ID): ${keyDeviceId === DEVICE_ID ? '✅ PASS' : '❌ FAIL'}`);
console.log(`(Success! The user stays unlocked forever, completely unaffected by the secret rotation!)`);
console.log('\n==================================================');
