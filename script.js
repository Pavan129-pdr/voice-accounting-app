let transactions = [];
let recognition;
let isWaitingForPayer = true;
let currentPayer = "";

if ('webkitSpeechRecognition' in window) {
  recognition = new webkitSpeechRecognition();
} else if ('SpeechRecognition' in window) {
  recognition = new SpeechRecognition();
} else {
  alert('Speech Recognition API is not supported in this browser.');
}

recognition.lang = "te-IN";
recognition.continuous = false;
recognition.interimResults = false;

function startListening() {
  recognition.start();
  document.getElementById('status').innerText = isWaitingForPayer ?
    'Listening for payer name...' : 'Listening for amount and description...';
}

recognition.onresult = function (event) {
  const transcript = event.results[0][0].transcript.trim();

  if (isWaitingForPayer) {
    currentPayer = transcript;
    document.getElementById('status').innerText = `Payer name set: ${currentPayer}`;
    isWaitingForPayer = false;
  } else {
    processAmountDescription(transcript);
    isWaitingForPayer = true;
  }
};

recognition.onerror = function (event) {
  document.getElementById('status').innerText = "Error: " + event.error;
};

function detectAmount(text) {
  let match = text.match(/[\d,]+/g);
  if (match) {
    let amount = parseInt(match[0].replace(/,/g, ''));
    return amount;
  }
  let teluguWords = {
    "ఒకటి": 1, "రెండు": 2, "మూడు": 3, "నాలుగు": 4,
    "ఐదు": 5, "ఆరు": 6, "ఏడు": 7, "ఎనిమిది": 8,
    "తొమ్మిది": 9, "పది": 10, "వెయ్యి": 1000, "వేలు": 1000, "వేయ్యాలు": 1000
  };
  let total = 0;
  for (let word in teluguWords) {
    if (text.includes(word)) {
      total += teluguWords[word];
    }
  }
  if (total > 0) return total;
  return null;
}

function processAmountDescription(text) {
  let amount = detectAmount(text);
  let desc = text;

  if (amount) {
    addTransaction(amount, currentPayer, desc);
    document.getElementById('status').innerText = `Transaction added for ${currentPayer}`;
    currentPayer = "";
  } else {
    alert("Amount not detected: " + text);
  }
}

function addTransaction(amount, payer, desc) {
  let now = new Date();
  transactions.push({
    amount,
    payer,
    desc,
    time: now
  });
  updateList();
  updateTotal();
}

function updateList() {
  let tbody = document.getElementById('txnBody');
  tbody.innerHTML = "";
  transactions.forEach(txn => {
    let tr = document.createElement('tr');
    tr.innerHTML = `<td>${txn.payer}</td><td>${txn.desc}</td><td>₹${txn.amount}</td><td>${txn.time.toLocaleTimeString()}</td>`;
    tbody.appendChild(tr);
  });
}

function updateTotal() {
  let today = new Date().toLocaleDateString();
  let total = transactions
    .filter(txn => txn.time.toLocaleDateString() === today)
    .reduce((sum, txn) => sum + txn.amount, 0);
  document.getElementById('total').innerText = '₹' + total;
}

document.getElementById('downloadPdfBtn').addEventListener('click', () => {
  const element = document.querySelector('.container');

  var opt = {
    margin: 0.5,
    filename: 'voice-accounting-report.pdf',
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 3 },
    jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
  };

  html2pdf().set(opt).from(element).save();
});
