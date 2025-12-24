const canvas = document.getElementById("wheel");
const ctx = canvas.getContext("2d");

// Medium fixed size
canvas.width = 300;
canvas.height = 300;

const items = [
  "Myvi","Wira","30k Coin","Rank King","1k Coin",
  "50M Money","10M Money","Free Siren","Myvi & Wira","Unlucky"
];

const colors = [
  "#ff7675","#ffd700","#ffeaa7","#ffa500","#fd79a8",
  "#fdcb6e","#a29bfe","#00cec9","#ff4500","#636e72"
];

const rareItems = ["Myvi","Wira","Rank King","Myvi & Wira"];

let angle = 0;
let spinning = false;
let currentTier = null;

const tickSound = document.getElementById("tickSound");
const cheerSound = document.getElementById("cheerSound");
const bonusIndicator = document.getElementById("bonusIndicator");
const resultDisplay = document.getElementById("result");

// ===== DRAW WHEEL =====
function drawWheel() {
  const slice = (2 * Math.PI) / items.length;
  const radius = canvas.width / 2;

  for (let i = 0; i < items.length; i++) {
    ctx.beginPath();
    ctx.fillStyle = colors[i];
    ctx.moveTo(radius, radius);
    ctx.arc(radius, radius, radius, angle + i*slice, angle + (i+1)*slice);
    ctx.fill();

    // Draw text
    ctx.save();
    ctx.translate(radius, radius);
    ctx.rotate(angle + i*slice + slice/2);
    ctx.textAlign = "right";
    ctx.fillStyle = "#000";
    ctx.font = "14px Arial";
    ctx.fillText(items[i], radius*0.9, 5);
    ctx.restore();
  }
}
drawWheel();

// ===== SHOW / HIDE PASSWORD =====
function togglePassword() {
  const pw = document.getElementById("password");
  pw.type = pw.type === "password" ? "text" : "password";
}

// ===== LOGIN =====
function login() {
  const d = new FormData();
  d.append("email", email.value);
  d.append("password", password.value);

  fetch("/login", { method: "POST", body: d })
    .then(r => r.json())
    .then(res => {
      if(res.error) {
        alert(res.error);
        return;
      }
      document.getElementById("loginBox").style.display = "none";
      document.getElementById("spinBox").style.display = "block";
      bonusIndicator.innerText = "";
    });
}

// ===== CLAIM BUTTON (persist) =====
let claimBtn = document.createElement("button");
claimBtn.id = "claimBtn";
claimBtn.textContent = "Claim Your Reward";
claimBtn.style.marginTop = "15px";
claimBtn.style.padding = "10px 20px";
claimBtn.style.fontSize = "16px";
claimBtn.style.fontWeight = "bold";
claimBtn.style.borderRadius = "6px";
claimBtn.style.border = "none";
claimBtn.style.background = "gold";
claimBtn.style.color = "#000";
claimBtn.style.cursor = "pointer";
claimBtn.style.display = "none";
document.getElementById("spinBox").appendChild(claimBtn);

function showClaimButton(item) {
  claimBtn.style.display = "inline-block";
  claimBtn.onclick = () => {
    const msg = `Spin Result\nItem: ${item}\nEmail: ${email.value}`;
    window.open(`https://wa.me/60189110954?text=${encodeURIComponent(msg)}`, "_blank");
  };
}

// ===== SPIN =====
function spin() {
  if (spinning) return;
  spinning = true;

  claimBtn.style.display = "none"; // hide claim button until spin ends

  const d = new FormData();
  d.append("email", email.value);
  d.append("chance", chance.value);

  fetch("/spin", { method: "POST", body: d })
    .then(r => {
      if (!r.ok) throw new Error();
      return r.json();
    })
    .then(res => {
      if(res.error){
        alert(res.error);
        spinning = false;
        return;
      }

      document.getElementById("spinsLeft").innerText = `Spins left: ${res.spins_left}`;
      currentTier = chance.value;

      if(currentTier === "SuperNemox") {
        bonusIndicator.innerText = "🔥 Rare Bonus Active: +4%";
      } else if(currentTier === "NemoxPrime") {
        bonusIndicator.innerText = "🔥 Rare Bonus Active: +8%";
      } else if(currentTier === "UltraNemox") {
        bonusIndicator.innerText = "💎 UltraNemox: RARE ONLY";
      } else {
        bonusIndicator.innerText = "";
      }

      startSpin(res.item);
    })
    .catch(() => {
      alert("Chance password salah atau spin habis!");
      spinning = false;
    });
}

// ===== SPIN ANIMATION =====
function startSpin(resultItem) {
  const slice = (2 * Math.PI) / items.length;
  const targetIndex = items.indexOf(resultItem);
  const targetAngle = (3 * Math.PI / 2) - (targetIndex * slice) - slice / 2;
  const spins = 8 * 2 * Math.PI;
  const finalAngle = spins + targetAngle;

  let start = angle;
  let startTime = null;
  let lastSlice = -1;

  function animate(time) {
    if (!startTime) startTime = time;
    const progress = Math.min((time - startTime) / 4000, 1);
    const ease = 1 - Math.pow(1 - progress, 3);

    angle = start + (finalAngle - start) * ease;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    drawWheel();

    const currentSlice = Math.floor(((angle % (2*Math.PI)) / (2*Math.PI)) * items.length);
    if(currentSlice !== lastSlice){
      tickSound.currentTime = 0;
      tickSound.play();
      lastSlice = currentSlice;
    }

    if(progress < 1){
      requestAnimationFrame(animate);
    } else {
      spinning = false;
      resultDisplay.innerText = "🎉 Result: " + resultItem;
      showClaimButton(resultItem);

      if(rareItems.includes(resultItem)){
        cheerSound.play();
        createAdvancedConfetti();
      }
    }
  }
  requestAnimationFrame(animate);
}

// ===== CONFETTI =====
function createAdvancedConfetti() {
  for(let i=0;i<60;i++){
    const c = document.createElement("div");
    c.className = "confetti";
    c.style.left = Math.random()*window.innerWidth+"px";
    c.style.backgroundColor = `hsl(${Math.random()*360},100%,50%)`;
    document.body.appendChild(c);

    let y = 0;
    const id = setInterval(()=>{
      y+=4;
      c.style.top=y+"px";
      if(y>window.innerHeight){
        c.remove();
        clearInterval(id);
      }
    },16);
  }
}
