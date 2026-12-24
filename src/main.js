const SIZE = 15;
const EMPTY = 0;
const BLACK = 1;
const WHITE = 2;
const DIRECTIONS = [[1, 0], [0, 1], [1, 1], [1, -1]];

const canvas = document.querySelector('#board');
const ctx = canvas.getContext('2d');
const gameState = document.querySelector('#gameState');
const turnLabel = document.querySelector('#turnLabel');
const moveCount = document.querySelector('#moveCount');
const recommendationTitle = document.querySelector('#recommendationTitle');
const recommendationText = document.querySelector('#recommendationText');
const lessonTitle = document.querySelector('#lessonTitle');
const lessonText = document.querySelector('#lessonText');
const winRate = document.querySelector('#winRate');
const confidenceFill = document.querySelector('#confidenceFill');

let board = createBoard();
let moves = [];
let currentPlayer = BLACK;
let gameOver = false;
let suggestion = { x: 7, y: 7, score: 0 };
let lastMove = null;
let winningLine = [];
let boardSize = 0;
let cell = 0;

function createBoard() {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill(EMPTY));
}

function resizeCanvas() {
  const size = Math.min(canvas.parentElement.clientWidth, 680);
  const pixelRatio = window.devicePixelRatio || 1;
  boardSize = size;
  canvas.width = size * pixelRatio;
  canvas.height = size * pixelRatio;
  canvas.style.width = `${size}px`;
  canvas.style.height = `${size}px`;
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  cell = size / (SIZE + 1);
  draw();
}

function point(x, y) {
  return { x: cell * (x + 1), y: cell * (y + 1) };
}

function draw() {
  if (!boardSize) return;
  ctx.clearRect(0, 0, boardSize, boardSize);
  const bg = ctx.createLinearGradient(0, 0, boardSize, boardSize);
  bg.addColorStop(0, '#ecd2a1');
  bg.addColorStop(1, '#d9b77d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, boardSize, boardSize);

  ctx.strokeStyle = 'rgba(69, 52, 31, .54)';
  ctx.lineWidth = 1;
  for (let i = 0; i < SIZE; i += 1) {
    const offset = cell * (i + 1);
    ctx.beginPath(); ctx.moveTo(offset, cell); ctx.lineTo(offset, boardSize - cell); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cell, offset); ctx.lineTo(boardSize - cell, offset); ctx.stroke();
  }
  [3, 7, 11].forEach((index) => {
    const center = point(index, index);
    ctx.fillStyle = '#574125';
    ctx.beginPath(); ctx.arc(center.x, center.y, Math.max(2.5, cell * .08), 0, Math.PI * 2); ctx.fill();
  });

  if (suggestion && !gameOver && board[suggestion.y]?.[suggestion.x] === EMPTY) drawSuggestion(suggestion);
  board.forEach((row, y) => row.forEach((value, x) => value && drawStone(x, y, value)));
  if (winningLine.length) drawWinningLine();
}

function drawStone(x, y, value) {
  const center = point(x, y);
  const radius = cell * .39;
  const gradient = ctx.createRadialGradient(center.x - radius * .35, center.y - radius * .35, radius * .1, center.x, center.y, radius);
  if (value === BLACK) {
    gradient.addColorStop(0, '#62746a'); gradient.addColorStop(1, '#172822');
  } else {
    gradient.addColorStop(0, '#fffdf5'); gradient.addColorStop(1, '#c9c8bd');
  }
  ctx.shadowColor = 'rgba(45, 34, 19, .25)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
  ctx.fillStyle = gradient;
  ctx.beginPath(); ctx.arc(center.x, center.y, radius, 0, Math.PI * 2); ctx.fill();
  ctx.shadowColor = 'transparent';
  if (lastMove?.x === x && lastMove?.y === y) {
    ctx.strokeStyle = value === BLACK ? '#f2b66d' : '#b56342'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(center.x, center.y, radius * .42, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawSuggestion(place) {
  const center = point(place.x, place.y);
  ctx.strokeStyle = 'rgba(191, 85, 54, .9)'; ctx.lineWidth = 2;
  ctx.setLineDash([4, 3]);
  ctx.beginPath(); ctx.arc(center.x, center.y, cell * .42, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(191, 85, 54, .92)';
  ctx.beginPath(); ctx.arc(center.x, center.y, 3, 0, Math.PI * 2); ctx.fill();
}

function drawWinningLine() {
  const start = point(winningLine[0].x, winningLine[0].y);
  const end = point(winningLine.at(-1).x, winningLine.at(-1).y);
  ctx.strokeStyle = '#d55a3e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(start.x, start.y); ctx.lineTo(end.x, end.y); ctx.stroke();
}

function cellFromEvent(event) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.round((event.clientX - rect.left) / cell - 1);
  const y = Math.round((event.clientY - rect.top) / cell - 1);
  return { x, y };
}

function handleBoardPointer(event) {
  if (gameOver || currentPlayer !== BLACK) return;
  const { x, y } = cellFromEvent(event);
  if (!inside(x, y) || board[y][x] !== EMPTY) return;
  placeStone(x, y, BLACK);
  if (!gameOver) window.setTimeout(computerMove, 420);
}

canvas.addEventListener('pointerup', (event) => {
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  event.preventDefault();
  handleBoardPointer(event);
});

function placeStone(x, y, player) {
  board[y][x] = player;
  moves.push({ x, y, player });
  lastMove = { x, y };
  moveCount.textContent = moves.length;
  const result = getWinner(x, y, player);
  if (result) {
    winningLine = result;
    gameOver = true;
    gameState.textContent = player === BLACK ? '这一盘赢得漂亮' : '我先连成五子啦';
    turnLabel.textContent = player === BLACK ? '恭喜你，黑棋获胜' : '再来一盘，下一次抓住机会';
    recommendationTitle.textContent = player === BLACK ? '胜利来自连续进攻' : '这里是复盘重点';
    recommendationText.textContent = player === BLACK ? '你把棋子连成了五子。记住这种“先做威胁，再逼对手回应”的节奏。' : '白棋完成连线。回看最后几手，通常能找到对方形成活三的起点。';
    lessonTitle.textContent = '复盘一下最后三手';
    lessonText.textContent = '找到第一次出现“必须防守”的位置，你会更快看懂棋局的转折。';
    confidenceFill.style.width = player === BLACK ? '88%' : '18%';
    winRate.textContent = player === BLACK ? '88%' : '12%';
  } else {
    currentPlayer = player === BLACK ? WHITE : BLACK;
    updateCoach();
  }
  draw();
}

function computerMove() {
  if (gameOver || currentPlayer !== WHITE) return;
  const best = findBestMove(WHITE, true);
  placeStone(best.x, best.y, WHITE);
}

function findBestMove(player, addVariety = false) {
  const opponent = player === BLACK ? WHITE : BLACK;
  const candidates = getCandidates();
  const scoredCandidates = candidates.map((candidate) => ({
    ...candidate,
    score: evaluatePoint(candidate.x, candidate.y, player) * 1.08
      + evaluatePoint(candidate.x, candidate.y, opponent) * .96,
  })).sort((first, second) => second.score - first.score);
  const best = scoredCandidates[0] || { x: 7, y: 7, score: 0 };
  if (addVariety && scoredCandidates.length > 1) return chooseVariedMove(scoredCandidates);
  return best;
}

function chooseVariedMove(candidates) {
  const bestScore = candidates[0].score;
  const tacticalMove = candidates.find((candidate) => candidate.score >= 100000);
  if (tacticalMove) return tacticalMove;

  const reasonableMoves = candidates
    .filter((candidate, index) => index < 6 && candidate.score >= bestScore * .84)
    .slice(0, 4);
  const totalWeight = reasonableMoves.reduce((sum, candidate, index) => {
    return sum + (reasonableMoves.length - index) ** 2;
  }, 0);
  let threshold = Math.random() * totalWeight;
  for (let index = 0; index < reasonableMoves.length; index += 1) {
    threshold -= (reasonableMoves.length - index) ** 2;
    if (threshold <= 0) return reasonableMoves[index];
  }
  return reasonableMoves[0] || candidates[0];
}

function getCandidates() {
  const occupied = moves.length;
  if (!occupied) return [{ x: 7, y: 7, score: 0 }];
  const candidates = [];
  const seen = new Set();
  for (const move of moves) {
    for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) {
      const x = move.x + dx; const y = move.y + dy;
      if (inside(x, y) && board[y][x] === EMPTY && !seen.has(`${x},${y}`)) {
        seen.add(`${x},${y}`); candidates.push({ x, y, score: 0 });
      }
    }
  }
  return candidates;
}

function evaluatePoint(x, y, player) {
  let score = 0;
  for (const [dx, dy] of DIRECTIONS) {
    const line = inspectLine(x, y, dx, dy, player);
    score += patternScore(line.count, line.openEnds);
  }
  return score;
}

function inspectLine(x, y, dx, dy, player) {
  let count = 1; let openEnds = 0;
  for (const sign of [1, -1]) {
    let step = 1; let stoppedBy = null;
    while (inside(x + dx * step * sign, y + dy * step * sign)) {
      const value = board[y + dy * step * sign][x + dx * step * sign];
      if (value !== player) { stoppedBy = value; break; }
      count += 1; step += 1;
    }
    if (stoppedBy === EMPTY || stoppedBy === null) openEnds += 1;
  }
  return { count, openEnds };
}

function patternScore(count, openEnds) {
  if (count >= 5) return 100000;
  if (count === 4 && openEnds === 2) return 12000;
  if (count === 4 && openEnds === 1) return 3000;
  if (count === 3 && openEnds === 2) return 900;
  if (count === 3 && openEnds === 1) return 180;
  if (count === 2 && openEnds === 2) return 80;
  if (count === 2 && openEnds === 1) return 18;
  return openEnds ? 5 : 1;
}

function updateCoach() {
  const recommended = findBestMove(currentPlayer === BLACK ? BLACK : WHITE);
  suggestion = recommended;
  const ourScore = evaluatePoint(recommended.x, recommended.y, BLACK);
  const theirScore = evaluatePoint(recommended.x, recommended.y, WHITE);
  const advantage = Math.max(-42, Math.min(42, (ourScore - theirScore) / 220));
  const percent = Math.round(50 + advantage);
  winRate.textContent = `${percent}%`;
  confidenceFill.style.width = `${percent}%`;
  if (currentPlayer === BLACK) {
    gameState.textContent = '你的回合 · 看看红圈';
    turnLabel.textContent = '轮到你 · 黑棋';
    recommendationTitle.textContent = `推荐落点：${coordinateName(recommended)}`;
    recommendationText.textContent = describeRecommendation(recommended);
    setLesson(recommended);
  } else {
    gameState.textContent = '我在想下一步';
    turnLabel.textContent = '电脑思考中 · 白棋';
    recommendationTitle.textContent = '轮到我落子';
    recommendationText.textContent = '红圈是我判断的攻防交汇点。你可以观察我为什么选择这里。';
  }
}

function describeRecommendation(place) {
  const score = evaluatePoint(place.x, place.y, BLACK);
  if (score >= 12000) return '这里可以直接形成五连，或者制造对手必须回应的强威胁。';
  if (score >= 900) return '这里能延长你的进攻线，形成活三，是值得优先争取的节奏。';
  const centerDistance = Math.abs(place.x - 7) + Math.abs(place.y - 7);
  return centerDistance <= 4 ? '靠近中心，向多个方向都有发展空间，适合稳步建立优势。' : '这里兼顾了自己的延展和对手的潜在威胁，先手价值很高。';
}

function setLesson(place) {
  const score = evaluatePoint(place.x, place.y, BLACK);
  if (score >= 12000) {
    lessonTitle.textContent = '发现胜负手';
    lessonText.textContent = '优先寻找能直接连五，或让对手只能防守的落点。进攻时，强制对方回应就是主动权。';
  } else if (score >= 900) {
    lessonTitle.textContent = '做出一个活三';
    lessonText.textContent = '两端都能继续延伸的三子很危险。对手如果不防，下一手就可能变成活四。';
  } else {
    lessonTitle.textContent = '先看自己的延展';
    lessonText.textContent = '每次落子前，先问自己：这颗棋能不能和已有棋子连成两到三个方向？';
  }
}

function getWinner(x, y, player) {
  for (const [dx, dy] of DIRECTIONS) {
    const line = [{ x, y }];
    for (const sign of [1, -1]) {
      let step = 1;
      while (inside(x + dx * step * sign, y + dy * step * sign) && board[y + dy * step * sign][x + dx * step * sign] === player) {
        line.push({ x: x + dx * step * sign, y: y + dy * step * sign }); step += 1;
      }
    }
    if (line.length >= 5) return line;
  }
  return null;
}

function inside(x, y) { return x >= 0 && x < SIZE && y >= 0 && y < SIZE; }
function coordinateName(place) { return `${String.fromCharCode(65 + place.x)}${place.y + 1}`; }

function resetGame() {
  board = createBoard(); moves = []; currentPlayer = BLACK; gameOver = false; suggestion = { x: 7, y: 7, score: 0 }; lastMove = null; winningLine = [];
  moveCount.textContent = '0'; gameState.textContent = '准备开局'; turnLabel.textContent = '轮到你 · 黑棋';
  recommendationTitle.textContent = '先占天元，稳稳开局'; recommendationText.textContent = '黑棋第一手推荐落在棋盘正中。这里的延展方向最多，最容易建立主动权。';
  lessonTitle.textContent = '中心比边角更有价值'; lessonText.textContent = '开局优先争夺中心，棋子向四个方向都能发展。不要急着贴着对方落子。'; winRate.textContent = '50%'; confidenceFill.style.width = '50%'; draw();
}

document.querySelector('#newGame').addEventListener('click', resetGame);
function undoMove() {
  if (!moves.length || gameOver) return;
  const count = Math.min(2, moves.length);
  for (let i = 0; i < count; i += 1) { const move = moves.pop(); board[move.y][move.x] = EMPTY; }
  lastMove = moves.at(-1) || null; currentPlayer = BLACK; updateCoach(); moveCount.textContent = moves.length; draw();
}

document.querySelector('#undoMove').addEventListener('click', undoMove);
document.querySelector('#mobileNewGame').addEventListener('click', resetGame);
document.querySelector('#mobileUndo').addEventListener('click', undoMove);
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
const SIZE = 15;
const EMPTY = 0;
const BLACK = 1;
const WHITE = 2;
const DIRECTIONS = [[1, 0], [0, 1], [1, 1], [1, -1]];

const canvas = document.querySelector('#board');
const ctx = canvas.getContext('2d');
const gameState = document.querySelector('#gameState');
const turnLabel = document.querySelector('#turnLabel');
const moveCount = document.querySelector('#moveCount');
const recommendationTitle = document.querySelector('#recommendationTitle');
const recommendationText = document.querySelector('#recommendationText');
const lessonTitle = document.querySelector('#lessonTitle');
const lessonText = document.querySelector('#lessonText');
const winRate = document.querySelector('#winRate');
const confidenceFill = document.querySelector('#confidenceFill');

let board = createBoard();
let moves = [];
let currentPlayer = BLACK;
let gameOver = false;
let suggestion = { x: 7, y: 7, score: 0 };
let lastMove = null;
let winningLine = [];
let boardSize = 0;
let cell = 0;

function createBoard() {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill(EMPTY));
}

function resizeCanvas() {
  const size = Math.min(canvas.parentElement.clientWidth, 680);
  const pixelRatio = window.devicePixelRatio || 1;
  boardSize = size;
  canvas.width = size * pixelRatio;
  canvas.height = size * pixelRatio;
  canvas.style.width = `${size}px`;
  canvas.style.height = `${size}px`;
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  cell = size / (SIZE + 1);
  draw();
}

function point(x, y) {
  return { x: cell * (x + 1), y: cell * (y + 1) };
}

function draw() {
  if (!boardSize) return;
  ctx.clearRect(0, 0, boardSize, boardSize);
  const bg = ctx.createLinearGradient(0, 0, boardSize, boardSize);
  bg.addColorStop(0, '#ecd2a1');
  bg.addColorStop(1, '#d9b77d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, boardSize, boardSize);

  ctx.strokeStyle = 'rgba(69, 52, 31, .54)';
  ctx.lineWidth = 1;
  for (let i = 0; i < SIZE; i += 1) {
    const offset = cell * (i + 1);
    ctx.beginPath(); ctx.moveTo(offset, cell); ctx.lineTo(offset, boardSize - cell); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cell, offset); ctx.lineTo(boardSize - cell, offset); ctx.stroke();
  }
  [3, 7, 11].forEach((index) => {
    const center = point(index, index);
    ctx.fillStyle = '#574125';
    ctx.beginPath(); ctx.arc(center.x, center.y, Math.max(2.5, cell * .08), 0, Math.PI * 2); ctx.fill();
  });

  if (suggestion && !gameOver && board[suggestion.y]?.[suggestion.x] === EMPTY) drawSuggestion(suggestion);
  board.forEach((row, y) => row.forEach((value, x) => value && drawStone(x, y, value)));
  if (winningLine.length) drawWinningLine();
}

function drawStone(x, y, value) {
  const center = point(x, y);
  const radius = cell * .39;
  const gradient = ctx.createRadialGradient(center.x - radius * .35, center.y - radius * .35, radius * .1, center.x, center.y, radius);
  if (value === BLACK) {
    gradient.addColorStop(0, '#62746a'); gradient.addColorStop(1, '#172822');
  } else {
    gradient.addColorStop(0, '#fffdf5'); gradient.addColorStop(1, '#c9c8bd');
  }
  ctx.shadowColor = 'rgba(45, 34, 19, .25)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
  ctx.fillStyle = gradient;
  ctx.beginPath(); ctx.arc(center.x, center.y, radius, 0, Math.PI * 2); ctx.fill();
  ctx.shadowColor = 'transparent';
  if (lastMove?.x === x && lastMove?.y === y) {
    ctx.strokeStyle = value === BLACK ? '#f2b66d' : '#b56342'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(center.x, center.y, radius * .42, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawSuggestion(place) {
  const center = point(place.x, place.y);
  ctx.strokeStyle = 'rgba(191, 85, 54, .9)'; ctx.lineWidth = 2;
  ctx.setLineDash([4, 3]);
  ctx.beginPath(); ctx.arc(center.x, center.y, cell * .42, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(191, 85, 54, .92)';
  ctx.beginPath(); ctx.arc(center.x, center.y, 3, 0, Math.PI * 2); ctx.fill();
}

function drawWinningLine() {
  const start = point(winningLine[0].x, winningLine[0].y);
  const end = point(winningLine.at(-1).x, winningLine.at(-1).y);
  ctx.strokeStyle = '#d55a3e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(start.x, start.y); ctx.lineTo(end.x, end.y); ctx.stroke();
}

function cellFromEvent(event) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.round((event.clientX - rect.left) / cell - 1);
  const y = Math.round((event.clientY - rect.top) / cell - 1);
  return { x, y };
}

function handleBoardPointer(event) {
  if (gameOver || currentPlayer !== BLACK) return;
  const { x, y } = cellFromEvent(event);
  if (!inside(x, y) || board[y][x] !== EMPTY) return;
  placeStone(x, y, BLACK);
  if (!gameOver) window.setTimeout(computerMove, 420);
}

canvas.addEventListener('pointerup', (event) => {
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  event.preventDefault();
  handleBoardPointer(event);
});

function placeStone(x, y, player) {
  board[y][x] = player;
  moves.push({ x, y, player });
  lastMove = { x, y };
  moveCount.textContent = moves.length;
  const result = getWinner(x, y, player);
  if (result) {
    winningLine = result;
    gameOver = true;
    gameState.textContent = player === BLACK ? '这一盘赢得漂亮' : '我先连成五子啦';
    turnLabel.textContent = player === BLACK ? '恭喜你，黑棋获胜' : '再来一盘，下一次抓住机会';
    recommendationTitle.textContent = player === BLACK ? '胜利来自连续进攻' : '这里是复盘重点';
    recommendationText.textContent = player === BLACK ? '你把棋子连成了五子。记住这种“先做威胁，再逼对手回应”的节奏。' : '白棋完成连线。回看最后几手，通常能找到对方形成活三的起点。';
    lessonTitle.textContent = '复盘一下最后三手';
    lessonText.textContent = '找到第一次出现“必须防守”的位置，你会更快看懂棋局的转折。';
    confidenceFill.style.width = player === BLACK ? '88%' : '18%';
    winRate.textContent = player === BLACK ? '88%' : '12%';
  } else {
    currentPlayer = player === BLACK ? WHITE : BLACK;
    updateCoach();
  }
  draw();
}

function computerMove() {
  if (gameOver || currentPlayer !== WHITE) return;
  const best = findBestMove(WHITE, true);
  placeStone(best.x, best.y, WHITE);
}

function findBestMove(player, addVariety = false) {
  const opponent = player === BLACK ? WHITE : BLACK;
  const candidates = getCandidates();
  const scoredCandidates = candidates.map((candidate) => ({
    ...candidate,
    score: evaluatePoint(candidate.x, candidate.y, player) * 1.08
      + evaluatePoint(candidate.x, candidate.y, opponent) * .96,
  })).sort((first, second) => second.score - first.score);
  const best = scoredCandidates[0] || { x: 7, y: 7, score: 0 };
  if (addVariety && scoredCandidates.length > 1) return chooseVariedMove(scoredCandidates);
  return best;
}

function chooseVariedMove(candidates) {
  const bestScore = candidates[0].score;
  const tacticalMove = candidates.find((candidate) => candidate.score >= 100000);
  if (tacticalMove) return tacticalMove;

  const reasonableMoves = candidates
    .filter((candidate, index) => index < 6 && candidate.score >= bestScore * .84)
    .slice(0, 4);
  const totalWeight = reasonableMoves.reduce((sum, candidate, index) => {
    return sum + (reasonableMoves.length - index) ** 2;
  }, 0);
  let threshold = Math.random() * totalWeight;
  for (let index = 0; index < reasonableMoves.length; index += 1) {
    threshold -= (reasonableMoves.length - index) ** 2;
    if (threshold <= 0) return reasonableMoves[index];
  }
  return reasonableMoves[0] || candidates[0];
}

function getCandidates() {
  const occupied = moves.length;
  if (!occupied) return [{ x: 7, y: 7, score: 0 }];
  const candidates = [];
  const seen = new Set();
  for (const move of moves) {
    for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) {
      const x = move.x + dx; const y = move.y + dy;
      if (inside(x, y) && board[y][x] === EMPTY && !seen.has(`${x},${y}`)) {
        seen.add(`${x},${y}`); candidates.push({ x, y, score: 0 });
      }
    }
  }
  return candidates;
}

function evaluatePoint(x, y, player) {
  let score = 0;
  for (const [dx, dy] of DIRECTIONS) {
    const line = inspectLine(x, y, dx, dy, player);
    score += patternScore(line.count, line.openEnds);
  }
  return score;
}

function inspectLine(x, y, dx, dy, player) {
  let count = 1; let openEnds = 0;
  for (const sign of [1, -1]) {
    let step = 1; let stoppedBy = null;
    while (inside(x + dx * step * sign, y + dy * step * sign)) {
      const value = board[y + dy * step * sign][x + dx * step * sign];
      if (value !== player) { stoppedBy = value; break; }
      count += 1; step += 1;
    }
    if (stoppedBy === EMPTY || stoppedBy === null) openEnds += 1;
  }
  return { count, openEnds };
}

function patternScore(count, openEnds) {
  if (count >= 5) return 100000;
  if (count === 4 && openEnds === 2) return 12000;
  if (count === 4 && openEnds === 1) return 3000;
  if (count === 3 && openEnds === 2) return 900;
  if (count === 3 && openEnds === 1) return 180;
  if (count === 2 && openEnds === 2) return 80;
  if (count === 2 && openEnds === 1) return 18;
  return openEnds ? 5 : 1;
}

function updateCoach() {
  const recommended = findBestMove(currentPlayer === BLACK ? BLACK : WHITE);
  suggestion = recommended;
  const ourScore = evaluatePoint(recommended.x, recommended.y, BLACK);
  const theirScore = evaluatePoint(recommended.x, recommended.y, WHITE);
  const advantage = Math.max(-42, Math.min(42, (ourScore - theirScore) / 220));
  const percent = Math.round(50 + advantage);
  winRate.textContent = `${percent}%`;
  confidenceFill.style.width = `${percent}%`;
  if (currentPlayer === BLACK) {
    gameState.textContent = '你的回合 · 看看红圈';
    turnLabel.textContent = '轮到你 · 黑棋';
    recommendationTitle.textContent = `推荐落点：${coordinateName(recommended)}`;
    recommendationText.textContent = describeRecommendation(recommended);
    setLesson(recommended);
  } else {
    gameState.textContent = '我在想下一步';
    turnLabel.textContent = '电脑思考中 · 白棋';
    recommendationTitle.textContent = '轮到我落子';
    recommendationText.textContent = '红圈是我判断的攻防交汇点。你可以观察我为什么选择这里。';
  }
}

function describeRecommendation(place) {
  const score = evaluatePoint(place.x, place.y, BLACK);
  if (score >= 12000) return '这里可以直接形成五连，或者制造对手必须回应的强威胁。';
  if (score >= 900) return '这里能延长你的进攻线，形成活三，是值得优先争取的节奏。';
  const centerDistance = Math.abs(place.x - 7) + Math.abs(place.y - 7);
  return centerDistance <= 4 ? '靠近中心，向多个方向都有发展空间，适合稳步建立优势。' : '这里兼顾了自己的延展和对手的潜在威胁，先手价值很高。';
}

function setLesson(place) {
  const score = evaluatePoint(place.x, place.y, BLACK);
  if (score >= 12000) {
    lessonTitle.textContent = '发现胜负手';
    lessonText.textContent = '优先寻找能直接连五，或让对手只能防守的落点。进攻时，强制对方回应就是主动权。';
  } else if (score >= 900) {
    lessonTitle.textContent = '做出一个活三';
    lessonText.textContent = '两端都能继续延伸的三子很危险。对手如果不防，下一手就可能变成活四。';
  } else {
    lessonTitle.textContent = '先看自己的延展';
    lessonText.textContent = '每次落子前，先问自己：这颗棋能不能和已有棋子连成两到三个方向？';
  }
}

function getWinner(x, y, player) {
  for (const [dx, dy] of DIRECTIONS) {
    const line = [{ x, y }];
    for (const sign of [1, -1]) {
      let step = 1;
      while (inside(x + dx * step * sign, y + dy * step * sign) && board[y + dy * step * sign][x + dx * step * sign] === player) {
        line.push({ x: x + dx * step * sign, y: y + dy * step * sign }); step += 1;
      }
    }
    if (line.length >= 5) return line;
  }
  return null;
}

function inside(x, y) { return x >= 0 && x < SIZE && y >= 0 && y < SIZE; }
function coordinateName(place) { return `${String.fromCharCode(65 + place.x)}${place.y + 1}`; }

function resetGame() {
  board = createBoard(); moves = []; currentPlayer = BLACK; gameOver = false; suggestion = { x: 7, y: 7, score: 0 }; lastMove = null; winningLine = [];
  moveCount.textContent = '0'; gameState.textContent = '准备开局'; turnLabel.textContent = '轮到你 · 黑棋';
  recommendationTitle.textContent = '先占天元，稳稳开局'; recommendationText.textContent = '黑棋第一手推荐落在棋盘正中。这里的延展方向最多，最容易建立主动权。';
  lessonTitle.textContent = '中心比边角更有价值'; lessonText.textContent = '开局优先争夺中心，棋子向四个方向都能发展。不要急着贴着对方落子。'; winRate.textContent = '50%'; confidenceFill.style.width = '50%'; draw();
}

document.querySelector('#newGame').addEventListener('click', resetGame);
function undoMove() {
  if (!moves.length || gameOver) return;
  const count = Math.min(2, moves.length);
  for (let i = 0; i < count; i += 1) { const move = moves.pop(); board[move.y][move.x] = EMPTY; }
  lastMove = moves.at(-1) || null; currentPlayer = BLACK; updateCoach(); moveCount.textContent = moves.length; draw();
}

document.querySelector('#undoMove').addEventListener('click', undoMove);
document.querySelector('#mobileNewGame').addEventListener('click', resetGame);
document.querySelector('#mobileUndo').addEventListener('click', undoMove);
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
const SIZE = 15;
const EMPTY = 0;
const BLACK = 1;
const WHITE = 2;
const DIRECTIONS = [[1, 0], [0, 1], [1, 1], [1, -1]];

const canvas = document.querySelector('#board');
const ctx = canvas.getContext('2d');
const gameState = document.querySelector('#gameState');
const turnLabel = document.querySelector('#turnLabel');
const moveCount = document.querySelector('#moveCount');
const recommendationTitle = document.querySelector('#recommendationTitle');
const recommendationText = document.querySelector('#recommendationText');
const lessonTitle = document.querySelector('#lessonTitle');
const lessonText = document.querySelector('#lessonText');
const winRate = document.querySelector('#winRate');
const confidenceFill = document.querySelector('#confidenceFill');

let board = createBoard();
let moves = [];
let currentPlayer = BLACK;
let gameOver = false;
let suggestion = { x: 7, y: 7, score: 0 };
let lastMove = null;
let winningLine = [];
let boardSize = 0;
let cell = 0;

function createBoard() {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill(EMPTY));
}

function resizeCanvas() {
  const size = Math.min(canvas.parentElement.clientWidth, 680);
  const pixelRatio = window.devicePixelRatio || 1;
  boardSize = size;
  canvas.width = size * pixelRatio;
  canvas.height = size * pixelRatio;
  canvas.style.width = `${size}px`;
  canvas.style.height = `${size}px`;
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  cell = size / (SIZE + 1);
  draw();
}

function point(x, y) {
  return { x: cell * (x + 1), y: cell * (y + 1) };
}

function draw() {
  if (!boardSize) return;
  ctx.clearRect(0, 0, boardSize, boardSize);
  const bg = ctx.createLinearGradient(0, 0, boardSize, boardSize);
  bg.addColorStop(0, '#ecd2a1');
  bg.addColorStop(1, '#d9b77d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, boardSize, boardSize);

  ctx.strokeStyle = 'rgba(69, 52, 31, .54)';
  ctx.lineWidth = 1;
  for (let i = 0; i < SIZE; i += 1) {
    const offset = cell * (i + 1);
    ctx.beginPath(); ctx.moveTo(offset, cell); ctx.lineTo(offset, boardSize - cell); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cell, offset); ctx.lineTo(boardSize - cell, offset); ctx.stroke();
  }
  [3, 7, 11].forEach((index) => {
    const center = point(index, index);
    ctx.fillStyle = '#574125';
    ctx.beginPath(); ctx.arc(center.x, center.y, Math.max(2.5, cell * .08), 0, Math.PI * 2); ctx.fill();
  });

  if (suggestion && !gameOver && board[suggestion.y]?.[suggestion.x] === EMPTY) drawSuggestion(suggestion);
  board.forEach((row, y) => row.forEach((value, x) => value && drawStone(x, y, value)));
  if (winningLine.length) drawWinningLine();
}

function drawStone(x, y, value) {
  const center = point(x, y);
  const radius = cell * .39;
  const gradient = ctx.createRadialGradient(center.x - radius * .35, center.y - radius * .35, radius * .1, center.x, center.y, radius);
  if (value === BLACK) {
    gradient.addColorStop(0, '#62746a'); gradient.addColorStop(1, '#172822');
  } else {
    gradient.addColorStop(0, '#fffdf5'); gradient.addColorStop(1, '#c9c8bd');
  }
  ctx.shadowColor = 'rgba(45, 34, 19, .25)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
  ctx.fillStyle = gradient;
  ctx.beginPath(); ctx.arc(center.x, center.y, radius, 0, Math.PI * 2); ctx.fill();
  ctx.shadowColor = 'transparent';
  if (lastMove?.x === x && lastMove?.y === y) {
    ctx.strokeStyle = value === BLACK ? '#f2b66d' : '#b56342'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(center.x, center.y, radius * .42, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawSuggestion(place) {
  const center = point(place.x, place.y);
  ctx.strokeStyle = 'rgba(191, 85, 54, .9)'; ctx.lineWidth = 2;
  ctx.setLineDash([4, 3]);
  ctx.beginPath(); ctx.arc(center.x, center.y, cell * .42, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(191, 85, 54, .92)';
  ctx.beginPath(); ctx.arc(center.x, center.y, 3, 0, Math.PI * 2); ctx.fill();
}

function drawWinningLine() {
  const start = point(winningLine[0].x, winningLine[0].y);
  const end = point(winningLine.at(-1).x, winningLine.at(-1).y);
  ctx.strokeStyle = '#d55a3e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(start.x, start.y); ctx.lineTo(end.x, end.y); ctx.stroke();
}

function cellFromEvent(event) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.round((event.clientX - rect.left) / cell - 1);
  const y = Math.round((event.clientY - rect.top) / cell - 1);
  return { x, y };
}

function handleBoardPointer(event) {
  if (gameOver || currentPlayer !== BLACK) return;
  const { x, y } = cellFromEvent(event);
  if (!inside(x, y) || board[y][x] !== EMPTY) return;
  placeStone(x, y, BLACK);
  if (!gameOver) window.setTimeout(computerMove, 420);
}

canvas.addEventListener('pointerup', (event) => {
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  event.preventDefault();
  handleBoardPointer(event);
});

function placeStone(x, y, player) {
  board[y][x] = player;
  moves.push({ x, y, player });
  lastMove = { x, y };
  moveCount.textContent = moves.length;
  const result = getWinner(x, y, player);
  if (result) {
    winningLine = result;
    gameOver = true;
    gameState.textContent = player === BLACK ? '这一盘赢得漂亮' : '我先连成五子啦';
    turnLabel.textContent = player === BLACK ? '恭喜你，黑棋获胜' : '再来一盘，下一次抓住机会';
    recommendationTitle.textContent = player === BLACK ? '胜利来自连续进攻' : '这里是复盘重点';
    recommendationText.textContent = player === BLACK ? '你把棋子连成了五子。记住这种“先做威胁，再逼对手回应”的节奏。' : '白棋完成连线。回看最后几手，通常能找到对方形成活三的起点。';
    lessonTitle.textContent = '复盘一下最后三手';
    lessonText.textContent = '找到第一次出现“必须防守”的位置，你会更快看懂棋局的转折。';
    confidenceFill.style.width = player === BLACK ? '88%' : '18%';
    winRate.textContent = player === BLACK ? '88%' : '12%';
  } else {
    currentPlayer = player === BLACK ? WHITE : BLACK;
    updateCoach();
  }
  draw();
}

function computerMove() {
  if (gameOver || currentPlayer !== WHITE) return;
  const best = findBestMove(WHITE);
  placeStone(best.x, best.y, WHITE);
}

function findBestMove(player) {
  const opponent = player === BLACK ? WHITE : BLACK;
  const candidates = getCandidates();
  let best = candidates[0] || { x: 7, y: 7, score: 0 };
  for (const candidate of candidates) {
    const attack = evaluatePoint(candidate.x, candidate.y, player);
    const defense = evaluatePoint(candidate.x, candidate.y, opponent);
    const score = attack * 1.08 + defense * .96;
    if (score > best.score) best = { ...candidate, score };
  }
  return best;
}

function getCandidates() {
  const occupied = moves.length;
  if (!occupied) return [{ x: 7, y: 7, score: 0 }];
  const candidates = [];
  const seen = new Set();
  for (const move of moves) {
    for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) {
      const x = move.x + dx; const y = move.y + dy;
      if (inside(x, y) && board[y][x] === EMPTY && !seen.has(`${x},${y}`)) {
        seen.add(`${x},${y}`); candidates.push({ x, y, score: 0 });
      }
    }
  }
  return candidates;
}

function evaluatePoint(x, y, player) {
  let score = 0;
  for (const [dx, dy] of DIRECTIONS) {
    const line = inspectLine(x, y, dx, dy, player);
    score += patternScore(line.count, line.openEnds);
  }
  return score;
}

function inspectLine(x, y, dx, dy, player) {
  let count = 1; let openEnds = 0;
  for (const sign of [1, -1]) {
    let step = 1; let stoppedBy = null;
    while (inside(x + dx * step * sign, y + dy * step * sign)) {
      const value = board[y + dy * step * sign][x + dx * step * sign];
      if (value !== player) { stoppedBy = value; break; }
      count += 1; step += 1;
    }
    if (stoppedBy === EMPTY || stoppedBy === null) openEnds += 1;
  }
  return { count, openEnds };
}

function patternScore(count, openEnds) {
  if (count >= 5) return 100000;
  if (count === 4 && openEnds === 2) return 12000;
  if (count === 4 && openEnds === 1) return 3000;
  if (count === 3 && openEnds === 2) return 900;
  if (count === 3 && openEnds === 1) return 180;
  if (count === 2 && openEnds === 2) return 80;
  if (count === 2 && openEnds === 1) return 18;
  return openEnds ? 5 : 1;
}

function updateCoach() {
  const recommended = findBestMove(currentPlayer === BLACK ? BLACK : WHITE);
  suggestion = recommended;
  const ourScore = evaluatePoint(recommended.x, recommended.y, BLACK);
  const theirScore = evaluatePoint(recommended.x, recommended.y, WHITE);
  const advantage = Math.max(-42, Math.min(42, (ourScore - theirScore) / 220));
  const percent = Math.round(50 + advantage);
  winRate.textContent = `${percent}%`;
  confidenceFill.style.width = `${percent}%`;
  if (currentPlayer === BLACK) {
    gameState.textContent = '你的回合 · 看看红圈';
    turnLabel.textContent = '轮到你 · 黑棋';
    recommendationTitle.textContent = `推荐落点：${coordinateName(recommended)}`;
    recommendationText.textContent = describeRecommendation(recommended);
    setLesson(recommended);
  } else {
    gameState.textContent = '我在想下一步';
    turnLabel.textContent = '电脑思考中 · 白棋';
    recommendationTitle.textContent = '轮到我落子';
    recommendationText.textContent = '红圈是我判断的攻防交汇点。你可以观察我为什么选择这里。';
  }
}

function describeRecommendation(place) {
  const score = evaluatePoint(place.x, place.y, BLACK);
  if (score >= 12000) return '这里可以直接形成五连，或者制造对手必须回应的强威胁。';
  if (score >= 900) return '这里能延长你的进攻线，形成活三，是值得优先争取的节奏。';
  const centerDistance = Math.abs(place.x - 7) + Math.abs(place.y - 7);
  return centerDistance <= 4 ? '靠近中心，向多个方向都有发展空间，适合稳步建立优势。' : '这里兼顾了自己的延展和对手的潜在威胁，先手价值很高。';
}

function setLesson(place) {
  const score = evaluatePoint(place.x, place.y, BLACK);
  if (score >= 12000) {
    lessonTitle.textContent = '发现胜负手';
    lessonText.textContent = '优先寻找能直接连五，或让对手只能防守的落点。进攻时，强制对方回应就是主动权。';
  } else if (score >= 900) {
    lessonTitle.textContent = '做出一个活三';
    lessonText.textContent = '两端都能继续延伸的三子很危险。对手如果不防，下一手就可能变成活四。';
  } else {
    lessonTitle.textContent = '先看自己的延展';
    lessonText.textContent = '每次落子前，先问自己：这颗棋能不能和已有棋子连成两到三个方向？';
  }
}

function getWinner(x, y, player) {
  for (const [dx, dy] of DIRECTIONS) {
    const line = [{ x, y }];
    for (const sign of [1, -1]) {
      let step = 1;
      while (inside(x + dx * step * sign, y + dy * step * sign) && board[y + dy * step * sign][x + dx * step * sign] === player) {
        line.push({ x: x + dx * step * sign, y: y + dy * step * sign }); step += 1;
      }
    }
    if (line.length >= 5) return line;
  }
  return null;
}

function inside(x, y) { return x >= 0 && x < SIZE && y >= 0 && y < SIZE; }
function coordinateName(place) { return `${String.fromCharCode(65 + place.x)}${place.y + 1}`; }

function resetGame() {
  board = createBoard(); moves = []; currentPlayer = BLACK; gameOver = false; suggestion = { x: 7, y: 7, score: 0 }; lastMove = null; winningLine = [];
  moveCount.textContent = '0'; gameState.textContent = '准备开局'; turnLabel.textContent = '轮到你 · 黑棋';
  recommendationTitle.textContent = '先占天元，稳稳开局'; recommendationText.textContent = '黑棋第一手推荐落在棋盘正中。这里的延展方向最多，最容易建立主动权。';
  lessonTitle.textContent = '中心比边角更有价值'; lessonText.textContent = '开局优先争夺中心，棋子向四个方向都能发展。不要急着贴着对方落子。'; winRate.textContent = '50%'; confidenceFill.style.width = '50%'; draw();
}

document.querySelector('#newGame').addEventListener('click', resetGame);
function undoMove() {
  if (!moves.length || gameOver) return;
  const count = Math.min(2, moves.length);
  for (let i = 0; i < count; i += 1) { const move = moves.pop(); board[move.y][move.x] = EMPTY; }
  lastMove = moves.at(-1) || null; currentPlayer = BLACK; updateCoach(); moveCount.textContent = moves.length; draw();
}

document.querySelector('#undoMove').addEventListener('click', undoMove);
document.querySelector('#mobileNewGame').addEventListener('click', resetGame);
document.querySelector('#mobileUndo').addEventListener('click', undoMove);
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
