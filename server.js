const express = require('express');
const bodyParser = require('body-parser');
const CryptoJS = require('crypto-js');
const cors = require('cors');
const basicAuth = require('basic-auth');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// Optional: very small basic auth middleware for saving messages (demo only)
function maybeAuth(req, res, next) {
  // If using saving feature, require basic auth. For now it simply continues.
  next();
}

// Helper: Caesar cipher
function caesarEncrypt(text, shift) {
  shift = ((shift % 26) + 26) % 26;
  return text.split('').map(ch => {
    const code = ch.charCodeAt(0);
    if (code >= 65 && code <= 90) {
      return String.fromCharCode(((code - 65 + shift) % 26) + 65);
    } else if (code >= 97 && code <= 122) {
      return String.fromCharCode(((code - 97 + shift) % 26) + 97);
    } else {
      return ch;
    }
  }).join('');
}
function caesarDecrypt(text, shift) {
  return caesarEncrypt(text, -shift);
}

// API: /encrypt
app.post('/encrypt', (req, res) => {
  const { plaintext, algorithm, options } = req.body || {};
  if (!plaintext || !algorithm) return res.status(400).json({ error: 'plaintext and algorithm are required' });

  try {
    let ciphertext = '';
    switch (algorithm) {
      case 'caesar':
        // options.shift expected integer
        const shift = parseInt((options && options.shift) || 3, 10);
        ciphertext = caesarEncrypt(plaintext, shift);
        break;
      case 'base64':
        ciphertext = Buffer.from(plaintext, 'utf8').toString('base64');
        break;
      case 'aes':
        // options.passphrase expected string
        if (!options || !options.passphrase) return res.status(400).json({ error: 'passphrase required for AES' });
        ciphertext = CryptoJS.AES.encrypt(plaintext, options.passphrase).toString();
        break;
      case 'sha256':
        ciphertext = CryptoJS.SHA256(plaintext).toString(CryptoJS.enc.Hex);
        break;
      default:
        return res.status(400).json({ error: 'Unknown algorithm' });
    }
    return res.json({ ciphertext });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'encryption failed' });
  }
});

// API: /decrypt
// API: /decrypt
app.post('/decrypt', (req, res) => {
  const { ciphertext, algorithm, options } = req.body || {};
  if (!ciphertext || !algorithm) {
    return res.status(400).json({ error: 'ciphertext and algorithm are required' });
  }

  try {
    let plaintext = '';

    switch (algorithm) {
      case 'caesar': {
        let shift = parseInt((options && options.shift) || 3, 10);
        if (isNaN(shift)) shift = 3;
        // reverse direction for decryption
        plaintext = caesarEncrypt(ciphertext, -shift);
        break;
      }

      case 'base64':
        plaintext = Buffer.from(ciphertext, 'base64').toString('utf8');
        break;

      case 'aes': {
        if (!options || !options.passphrase) {
          return res.status(400).json({ error: 'passphrase required for AES' });
        }
        const bytes = CryptoJS.AES.decrypt(ciphertext, options.passphrase);
        plaintext = bytes.toString(CryptoJS.enc.Utf8);
        break;
      }

      case 'sha256':
        return res.status(400).json({ error: 'SHA-256 is a hash — not decryptable' });

      default:
        return res.status(400).json({ error: 'Unknown algorithm' });
    }

    // ✅ Return decrypted plaintext
    return res.json({ plaintext });

  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Decryption failed (check passphrase or shift value)' });
  }
});

// Serve static files from public folder
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
