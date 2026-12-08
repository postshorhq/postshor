import { keccak256, deriveNumsCanary } from './nums-canary.mjs';
const empty = keccak256('').toString('hex');
console.log('Keccak256 empty:', empty, 'OK:', empty === 'c5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470');
console.log('NUMS Canary:', JSON.stringify(deriveNumsCanary(), null, 2));
