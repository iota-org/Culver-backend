import * as libsignal from '@signalapp/libsignal-client';

export const signalService = {
  // Validate that a base64 string is a valid public key
  validatePublicKey(base64Key: string): boolean {
    try {
      const keyBytes = Buffer.from(base64Key, 'base64');
      libsignal.PublicKey.deserialize(keyBytes);
      return true;
    } catch {
      return false;
    }
  },

  // Validate a signed prekey signature
  validateSignedPrekey(
    identityPublicKeyBase64: string,
    signedPrekeyBase64: string,
    signatureBase64: string,
  ): boolean {
    try {
      const identityKeyBytes = Buffer.from(identityPublicKeyBase64, 'base64');
      const signedPrekeyBytes = Buffer.from(signedPrekeyBase64, 'base64');
      const signatureBytes = Buffer.from(signatureBase64, 'base64');

      const identityKey = libsignal.PublicKey.deserialize(identityKeyBytes);
      const signedPrekey = libsignal.PublicKey.deserialize(signedPrekeyBytes);

      return identityKey.verify(signedPrekey.serialize(), signatureBytes);
    } catch {
      return false;
    }
  },

  // Validate a one-time prekey is a valid public key
  validateOneTimePrekey(base64Key: string): boolean {
    return this.validatePublicKey(base64Key);
  },
};
