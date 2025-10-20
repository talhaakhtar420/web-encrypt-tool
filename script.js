const algorithmSelect = document.getElementById('algorithm');
const caesarOptions = document.getElementById('caesarOptions');
const aesOptions = document.getElementById('aesOptions');
const plaintextEl = document.getElementById('plaintext');
const resultEl = document.getElementById('result');
const encryptBtn = document.getElementById('encryptBtn');
const decryptBtn = document.getElementById('decryptBtn');
const copyBtn = document.getElementById('copyBtn');
const clearBtn = document.getElementById('clearBtn');
const shiftInput = document.getElementById('shift');
const passphraseInput = document.getElementById('passphrase');

algorithmSelect.addEventListener('change', () => {
  caesarOptions.style.display = 'none';
  aesOptions.style.display = 'none';
  if (algorithmSelect.value === 'caesar') caesarOptions.style.display = 'block';
  if (algorithmSelect.value === 'aes') aesOptions.style.display = 'block';
});

function showError(msg) { alert(msg); }

function collectOptions() {
  const alg = algorithmSelect.value;
  if (alg === 'caesar') return { shift: parseInt(shiftInput.value || '3', 10) };
  if (alg === 'aes') return { passphrase: passphraseInput.value };
  return {};
}

async function apiCall(path, payload) {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'API error');
  return data;
}

encryptBtn.addEventListener('click', async () => {
  const plaintext = plaintextEl.value.trim();
  const algorithm = algorithmSelect.value;
  if (!plaintext) return showError('Enter plain text');
  if (!algorithm) return showError('Select algorithm');
  if (algorithm === 'aes' && (!passphraseInput.value || passphraseInput.value.length < 6)) {
    return showError('AES requires a passphrase of at least 6 characters');
  }

  const payload = { plaintext, algorithm, options: collectOptions() };
  try {
    const data = await apiCall('/encrypt', payload);
    resultEl.value = data.ciphertext || '';
  } catch (e) { showError(e.message); }
});

decryptBtn.addEventListener('click', async () => {
  const ciphertext = resultEl.value.trim();
  const algorithm = algorithmSelect.value;
  if (!ciphertext) return showError('Put ciphertext into Result box');
  if (!algorithm) return showError('Select algorithm');
  if (algorithm === 'aes' && (!passphraseInput.value || passphraseInput.value.length < 6)) {
    return showError('AES requires the same passphrase used for encryption');
  }

  const payload = { ciphertext, algorithm, options: collectOptions() };
  try {
    const data = await apiCall('/decrypt', payload);
    if (data.plaintext !== undefined) plaintextEl.value = data.plaintext;
    else showError('No plaintext returned');
  } catch (e) { showError(e.message); }
});

copyBtn.addEventListener('click', async () => {
  await navigator.clipboard.writeText(resultEl.value);
  alert('Copied to clipboard');
});

clearBtn.addEventListener('click', () => {
  plaintextEl.value = '';
  resultEl.value = '';
});
