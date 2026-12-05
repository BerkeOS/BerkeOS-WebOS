
        const ChessGame = {
            board: [],
            turn: 'w',
            selected: null,
            legalTargets: [],
            gameOver: false,
            gameOverMsg: '',
            aiThinking: false,
            net: null,
            myColor: 'w',

            isOnline: function() { return !!(this.net && this.net.online); },
            me: function() { return this.isOnline() ? this.myColor : 'w'; },

            init: function() {
                if (!this.isOnline()) this.myColor = 'w';
                this.board = this.initialBoard();
                this.turn = 'w';
                this.selected = null;
                this.legalTargets = [];
                this.gameOver = false;
                this.gameOverMsg = '';
                this.aiThinking = false;
                this.last = null;
                this.cap = { w: [], b: [] };
            },

            initialBoard: function() {
                const b = Array.from({ length: 8 }, () => Array(8).fill(null));
                const back = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
                for (let c = 0; c < 8; c++) {
                    b[0][c] = 'b' + back[c];
                    b[1][c] = 'bP';
                    b[6][c] = 'wP';
                    b[7][c] = 'w' + back[c];
                }
                return b;
            },

            inBounds: function(r, c) { return r >= 0 && r < 8 && c >= 0 && c < 8; },
            pieceColor: function(p) { return p ? p[0] : null; },

            pseudoMoves: function(r, c) {
                const p = this.board[r][c];
                if (!p) return [];
                const color = p[0], type = p[1];
                const moves = [];
                const dir = color === 'w' ? -1 : 1;
                const enemyColor = color === 'w' ? 'b' : 'w';

                const addSlide = (deltas) => {
                    deltas.forEach(([dr, dc]) => {
                        let nr = r + dr, nc = c + dc;
                        while (this.inBounds(nr, nc)) {
                            const target = this.board[nr][nc];
                            if (!target) { moves.push([nr, nc]); }
                            else { if (this.pieceColor(target) === enemyColor) moves.push([nr, nc]); break; }
                            nr += dr; nc += dc;
                        }
                    });
                };

                if (type === 'P') {
                    if (this.inBounds(r + dir, c) && !this.board[r + dir][c]) {
                        moves.push([r + dir, c]);
                        const startRow = color === 'w' ? 6 : 1;
                        if (r === startRow && !this.board[r + 2 * dir][c]) moves.push([r + 2 * dir, c]);
                    }
                    [[dir, -1], [dir, 1]].forEach(([dr, dc]) => {
                        const nr = r + dr, nc = c + dc;
                        if (this.inBounds(nr, nc) && this.board[nr][nc] && this.pieceColor(this.board[nr][nc]) === enemyColor) {
                            moves.push([nr, nc]);
                        }
                    });
                } else if (type === 'N') {
                    [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]].forEach(([dr, dc]) => {
                        const nr = r + dr, nc = c + dc;
                        if (this.inBounds(nr, nc) && this.pieceColor(this.board[nr][nc]) !== color) moves.push([nr, nc]);
                    });
                } else if (type === 'B') {
                    addSlide([[-1, -1], [-1, 1], [1, -1], [1, 1]]);
                } else if (type === 'R') {
                    addSlide([[-1, 0], [1, 0], [0, -1], [0, 1]]);
                } else if (type === 'Q') {
                    addSlide([[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]]);
                } else if (type === 'K') {
                    [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]].forEach(([dr, dc]) => {
                        const nr = r + dr, nc = c + dc;
                        if (this.inBounds(nr, nc) && this.pieceColor(this.board[nr][nc]) !== color) moves.push([nr, nc]);
                    });
                }
                return moves;
            },

            findKing: function(color) {
                for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (this.board[r][c] === color + 'K') return [r, c];
                return null;
            },

            isSquareAttacked: function(r, c, byColor) {
                for (let rr = 0; rr < 8; rr++) {
                    for (let cc = 0; cc < 8; cc++) {
                        const p = this.board[rr][cc];
                        if (p && p[0] === byColor) {
                            if (this.pseudoMoves(rr, cc).some(([mr, mc]) => mr === r && mc === c)) return true;
                        }
                    }
                }
                return false;
            },

            inCheck: function(color) {
                const k = this.findKing(color);
                if (!k) return false;
                return this.isSquareAttacked(k[0], k[1], color === 'w' ? 'b' : 'w');
            },

            legalMoves: function(r, c) {
                const p = this.board[r][c];
                if (!p) return [];
                const color = p[0];
                return this.pseudoMoves(r, c).filter(([nr, nc]) => {
                    const captured = this.board[nr][nc];
                    const original = this.board[r][c];
                    this.board[nr][nc] = original;
                    this.board[r][c] = null;
                    const stillCheck = this.inCheck(color);
                    this.board[r][c] = original;
                    this.board[nr][nc] = captured;
                    return !stillCheck;
                });
            },

            allLegalMoves: function(color) {
                const all = [];
                for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
                    const p = this.board[r][c];
                    if (p && p[0] === color) {
                        this.legalMoves(r, c).forEach(([nr, nc]) => all.push({ from: [r, c], to: [nr, nc] }));
                    }
                }
                return all;
            },

            makeMove: function(from, to) {
                const [r, c] = from, [nr, nc] = to;
                const piece = this.board[r][c];
                const taken = this.board[nr][nc];
                if (taken) { if (!this.cap) this.cap = { w: [], b: [] }; this.cap[piece[0]].push(taken); }
                this.last = { from: [r, c], to: [nr, nc] };
                this.board[nr][nc] = piece;
                this.board[r][c] = null;
                if (piece[1] === 'P' && (nr === 0 || nr === 7)) {
                    this.board[nr][nc] = piece[0] + 'Q';
                }
                this.turn = this.turn === 'w' ? 'b' : 'w';
            },

            evaluate: function() {
                const values = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };
                let score = 0;
                for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
                    const p = this.board[r][c];
                    if (p) score += p[0] === 'w' ? values[p[1]] : -values[p[1]];
                }
                return score;
            },

            aiMove: function() {
                const moves = this.allLegalMoves('b');
                if (!moves.length) return null;
                let bestScore = Infinity;
                let bestMoves = [];
                moves.forEach(mv => {
                    const captured = this.board[mv.to[0]][mv.to[1]];
                    const piece = this.board[mv.from[0]][mv.from[1]];
                    this.board[mv.to[0]][mv.to[1]] = piece;
                    this.board[mv.from[0]][mv.from[1]] = null;
                    const score = this.evaluate();
                    this.board[mv.from[0]][mv.from[1]] = piece;
                    this.board[mv.to[0]][mv.to[1]] = captured;
                    if (score < bestScore) { bestScore = score; bestMoves = [mv]; }
                    else if (score === bestScore) bestMoves.push(mv);
                });
                return bestMoves[Math.floor(Math.random() * bestMoves.length)];
            }
        };

        function setupChess(win) {
            ChessGame.init();
            renderChessBoard();
        }

        const CHESS_CSS = `<style>
.ch-root{position:absolute;inset:0;container-type:size;overflow:hidden;background:radial-gradient(ellipse at 50% 30%,#1f2e52 0%,#0d1428 60%,#060912 100%);color:#fff;font-family:system-ui,'Segoe UI',sans-serif}
.ch-in{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.5em;padding:.6em;box-sizing:border-box;font-size:clamp(11px,1.9cqmin,16px);--bs:max(160px,min(94cqw,calc(100cqh - 15em),860px))}
.ch-st{display:flex;align-items:center;gap:.6em;padding:.4em 1.1em;border-radius:2em;background:rgba(255,255,255,.08);font-weight:700;max-width:96%;text-align:center}
.ch-st.me{background:linear-gradient(90deg,#1d78e6,#2fb7ff)}
.ch-turn{width:.95em;height:.95em;border-radius:50%;border:.14em solid #fff;flex:none}.ch-turn.w{background:#fff}.ch-turn.b{background:#15151b}
.ch-chk{background:#ff4d4d;color:#fff;border-radius:.6em;padding:.05em .55em;font-size:.9em}
.ch-net{font-size:.85em;color:#7fe0ff;margin-top:-.2em}
.ch-side{width:var(--bs);display:flex;align-items:center;gap:.5em;min-height:1.9em;font-size:.95em}
.ch-side b{font-weight:700;opacity:.9}
.ch-cp{font-size:1.25em;line-height:1;margin-left:-.28em;text-shadow:0 0 .05em #000}
.ch-cp.w{color:#fff}.ch-cp.b{color:#1b1b22;text-shadow:0 0 .06em rgba(255,255,255,.5)}
.ch-adv{font-weight:800;color:#7fe0ff;margin-left:.3em}
.ch-board{width:var(--bs);height:var(--bs);display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);border-radius:.5em;overflow:hidden;box-shadow:0 .6em 2em rgba(0,0,0,.6),0 0 0 .3em #2a2118;flex:none}
.ch-sq{position:relative;display:flex;align-items:center;justify-content:center;cursor:pointer;min-width:0;min-height:0}
.ch-sq.light{background:#eed9b6;color:#b07d56}.ch-sq.dark{background:#b07d56;color:#eed9b6}
.ch-sq.lm{background-image:linear-gradient(rgba(255,214,0,.4),rgba(255,214,0,.4))}
.ch-sq.chk{background-image:radial-gradient(circle,rgba(255,40,40,.95) 0,rgba(255,40,40,.35) 55%,transparent 75%)}
.ch-sq.selected{background-image:linear-gradient(rgba(0,200,255,.5),rgba(0,200,255,.5));box-shadow:inset 0 0 0 .2em rgba(0,212,255,.95)}
.ch-sq:hover{filter:brightness(1.07)}
.ch-co{position:absolute;font-size:calc(var(--bs) / 8 * .17);font-weight:800;line-height:1;pointer-events:none;opacity:.85}
.ch-co.r{left:.25em;top:.2em}.ch-co.f{right:.25em;bottom:.15em}
.ch-pc{font-size:calc(var(--bs) / 8 * .84);line-height:1;user-select:none;position:relative;z-index:1}
.ch-pc.w{color:#fff;text-shadow:0 .025em 0 #111,.025em 0 0 #111,-.025em 0 0 #111,0 -.025em 0 #111,0 .07em .09em rgba(0,0,0,.5)}
.ch-pc.b{color:#17171d;text-shadow:0 0 .03em rgba(255,255,255,.4),0 .06em .09em rgba(0,0,0,.35)}
.ch-dot{position:absolute;width:30%;height:30%;border-radius:50%;background:rgba(15,35,55,.38);z-index:2}
.ch-sq.cap .ch-dot{width:88%;height:88%;background:transparent;border:calc(var(--bs) / 8 * .09) solid rgba(15,35,55,.4)}
.ch-bar{display:flex;gap:.5em;flex-wrap:wrap;justify-content:center}
.ch-btn{padding:.5em 1.1em;border-radius:.8em;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.08);color:#fff;font:600 1em system-ui,sans-serif;cursor:pointer}
.ch-btn:hover{background:rgba(255,255,255,.16)}
.ch-btn.pri{background:linear-gradient(#2fb7ff,#1d78e6);border-color:rgba(255,255,255,.4)}
.ch-btn.onl{background:rgba(0,212,255,.14);border-color:rgba(0,212,255,.4);color:#7fe0ff}
.ch-btn.red{background:rgba(255,80,80,.16);border-color:rgba(255,80,80,.4);color:#ff9a9a}
.ch-note{font-size:.78em;color:rgba(255,255,255,.4);text-align:center}
@container (max-height:640px){.ch-note{display:none}}
</style>`;

        function renderChessBoard() {
            const win = document.querySelector('.window[data-app="chess"]');
            if (!win) return;
            const body = win.querySelector('.window-body');
            const sym = { K: '♚\uFE0E', Q: '♛\uFE0E', R: '♜\uFE0E', B: '♝\uFE0E', N: '♞\uFE0E', P: '♟\uFE0E' };
            const G = ChessGame, online = G.isOnline();
            const flip = online && G.myColor === 'b';
            const last = G.last || null, cap = G.cap || { w: [], b: [] };
            const king = (!G.gameOver || G.gameOverMsg) ? G.findKing(G.turn) : null;
            const checked = king && G.inCheck(G.turn) ? king : null;
            const isLM = (r, c) => last && ((last.from[0] === r && last.from[1] === c) || (last.to[0] === r && last.to[1] === c));
            let sq = '';
            for (let rr = 0; rr < 8; rr++) {
                for (let cc = 0; cc < 8; cc++) {
                    const r = flip ? 7 - rr : rr, c = flip ? 7 - cc : cc;
                    const piece = G.board[r][c];
                    const sel = G.selected && G.selected[0] === r && G.selected[1] === c;
                    const tgt = G.legalTargets.some(([tr, tc]) => tr === r && tc === c);
                    const cls = ['ch-sq', (r + c) % 2 === 0 ? 'light' : 'dark', sel ? 'selected' : '', isLM(r, c) ? 'lm' : '', checked && checked[0] === r && checked[1] === c ? 'chk' : '', tgt && piece ? 'cap' : ''].filter(Boolean).join(' ');
                    sq += `<div class="${cls}" onclick="chessSquareClick(${r},${c})">${cc === 0 ? `<i class="ch-co r">${8 - r}</i>` : ''}${rr === 7 ? `<i class="ch-co f">${'abcdefgh'[c]}</i>` : ''}${piece ? `<span class="ch-pc ${piece[0]}">${sym[piece[1]]}</span>` : ''}${tgt ? '<i class="ch-dot"></i>' : ''}</div>`;
                }
            }
            const clean = (s) => String(s || '').replace(/^[^\p{L}\p{N}]+/u, '');
            const myName = G.myColor === 'w' ? tl('l.chess.white') : tl('l.chess.black');
            let status, mine = false;
            if (G.gameOver) status = clean(G.gameOverMsg);
            else if (online) { mine = G.turn === G.myColor; status = mine ? tl('l.chess.your_turn') + ' (' + myName + ')' : tl('l.chess.opponent_s_turn'); }
            else if (G.turn === 'w') { mine = true; status = clean(t('chess.your_turn', 'Sıra sende (Beyaz)')); }
            else status = G.aiThinking ? clean(t('chess.ai_thinking', 'BerkeAI düşünüyor…')) : clean(t('chess.ai_turn', "Sıra BerkeAI'da (Siyah)"));
            const val = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 }, sum = (a) => a.reduce((s, p) => s + (val[p[1]] || 0), 0);
            const adv = sum(cap.w) - sum(cap.b);
            const row = (color, label, caps, ahead) => `<div class="ch-side"><i class="ch-turn ${color}"></i><b>${label}</b><span>${caps.map(p => `<span class="ch-cp ${p[0]}">${sym[p[1]]}</span>`).join('')}</span>${ahead > 0 ? `<span class="ch-adv">+${ahead}</span>` : ''}</div>`;
            const nameOf = (color) => online ? (color === G.myColor ? tl('l.chess.you') : tl('l.chess.opponent')) : (color === 'w' ? tl('l.chess.you') : 'BerkeAI');
            const top = flip ? 'w' : 'b', bot = flip ? 'b' : 'w';
            const advOf = (color) => color === 'w' ? adv : -adv;
            const label = G.net && G.net.label ? G.net.label() : '';
            body.innerHTML = `${CHESS_CSS}<div class="ch-root"><div class="ch-in">
                <div class="ch-st${mine && !G.gameOver ? ' me' : ''}">${G.gameOver ? '' : `<i class="ch-turn ${G.turn}"></i>`}<span>${status}</span>${checked && !G.gameOver ? `<span class="ch-chk">${tl('l.chess.check')}</span>` : ''}</div>
                ${label ? `<div class="ch-net">${label}</div>` : ''}
                ${row(top, nameOf(top), cap[top], advOf(top))}
                <div class="ch-board">${sq}</div>
                ${row(bot, nameOf(bot), cap[bot], advOf(bot))}
                <div class="ch-bar">
                    <button class="ch-btn pri" onclick="chessNewGame()">${clean(t('chess.new_game', 'Yeni Oyun'))}</button>
                    <button class="ch-btn onl" onclick="chessOpenOnline()">${tl('l.chess.online_1v1')}</button>
                    ${online && !G.gameOver ? `<button class="ch-btn red" onclick="chessResign()">${tl('l.chess.resign')}</button>` : ''}
                    <button class="ch-btn" onclick="PgnReplay.open()">${tl('l.chess.load_replay_pgn')}</button>
                </div>
                <div class="ch-note">${t('chess.note', 'Not: rok ve en passant bu sürümde yok, terfi otomatik vezir olur.')}</div>
            </div></div>`;
        }

        function chessSquareClick(r, c) {
            const me = ChessGame.me();
            if (ChessGame.gameOver || ChessGame.turn !== me || ChessGame.aiThinking) return;
            const piece = ChessGame.board[r][c];
            if (ChessGame.selected) {
                const [sr, sc] = ChessGame.selected;
                const isTarget = ChessGame.legalTargets.some(([tr, tc]) => tr === r && tc === c);
                if (isTarget) {
                    ChessGame.makeMove([sr, sc], [r, c]);
                    ChessGame.selected = null;
                    ChessGame.legalTargets = [];
                    if (ChessGame.isOnline()) ChessGame.net.send({ t: 'move', from: [sr, sc], to: [r, c] });
                    chessCheckGameEnd();
                    renderChessBoard();
                    if (!ChessGame.isOnline() && !ChessGame.gameOver && ChessGame.turn === 'b') {
                        ChessGame.aiThinking = true;
                        renderChessBoard();
                        setTimeout(chessDoAIMove, 500);
                    }
                    return;
                }
                if (piece && piece[0] === me) {
                    ChessGame.selected = [r, c];
                    ChessGame.legalTargets = ChessGame.legalMoves(r, c);
                } else {
                    ChessGame.selected = null;
                    ChessGame.legalTargets = [];
                }
            } else if (piece && piece[0] === me) {
                ChessGame.selected = [r, c];
                ChessGame.legalTargets = ChessGame.legalMoves(r, c);
            }
            renderChessBoard();
        }

        function chessDoAIMove() {
            const mv = ChessGame.aiMove();
            ChessGame.aiThinking = false;
            if (mv) {
                ChessGame.makeMove(mv.from, mv.to);
                chessCheckGameEnd();
            }
            renderChessBoard();
        }

        function chessNewGame() {
            if (ChessGame.isOnline()) { ChessGame.net.restart(); return; }
            ChessGame.init(); renderChessBoard();
        }

        function chessResign() {
            if (!ChessGame.isOnline() || ChessGame.gameOver) return;
            ChessGame.net.send({ t: 'resign' });
            ChessGame.gameOver = true;
            ChessGame.gameOverMsg = '🏳️ ' + tl('l.chess.you_resigned');
            renderChessBoard();
        }

        function chessOnlineMsg(m) {
            if (m.t === 'resign') {
                if (ChessGame.gameOver) return;
                ChessGame.gameOver = true;
                ChessGame.gameOverMsg = '🏳️ ' + tl('l.chess.opponent_resigned_you_win');
                renderChessBoard();
                return;
            }
            if (m.t !== 'move' || ChessGame.gameOver) return;
            const ok = (a) => Array.isArray(a) && a.length === 2 && a.every(n => Number.isInteger(n) && n >= 0 && n < 8);
            if (!ok(m.from) || !ok(m.to)) return;
            const opp = ChessGame.myColor === 'w' ? 'b' : 'w';
            if (ChessGame.turn !== opp) return;
            const piece = ChessGame.board[m.from[0]][m.from[1]];
            if (!piece || piece[0] !== opp) return;
            if (!ChessGame.legalMoves(m.from[0], m.from[1]).some(([tr, tc]) => tr === m.to[0] && tc === m.to[1])) return;
            ChessGame.makeMove(m.from, m.to);
            ChessGame.selected = null; ChessGame.legalTargets = [];
            chessCheckGameEnd();
            renderChessBoard();
        }

        function chessOpenOnline() {
            const win = document.querySelector('.window[data-app="chess"]');
            if (!win) return;
            const go = () => {
                if (!ChessGame.net || ChessGame.net._gone || ChessGame.net.container !== win) {
                    if (ChessGame.net) { try { ChessGame.net.destroy(); } catch (e) {} }
                    ChessGame.net = GameP2P.attach('chess', win, {
                        onStart: (info) => {
                            ChessGame.myColor = info.role === 'host' ? 'w' : 'b';
                            ChessGame.init();
                            ChessGame.myColor = info.role === 'host' ? 'w' : 'b';
                            renderChessBoard();
                        },
                        onMsg: (m) => chessOnlineMsg(m),
                        onEnd: () => {
                            if (!ChessGame.gameOver) {
                                ChessGame.gameOver = true;
                                ChessGame.gameOverMsg = '🔌 ' + tl('l.battleship.opponent_left');
                            }
                            ChessGame.myColor = 'w';
                            renderChessBoard();
                        },
                        onState: () => renderChessBoard()
                    });
                }
                ChessGame.net.open();
            };
            if (window.GameP2P) go();
            else if (typeof loadLazyScript === 'function') loadLazyScript('js/apps/games/game-p2p.js').then(go).catch(() => showNotification('♟️', tl('l.chess.p2p_module_could_not_load'), '♟️'));
        }

        function chessCheckGameEnd() {
            const color = ChessGame.turn;
            const moves = ChessGame.allLegalMoves(color);
            if (moves.length === 0) {
                ChessGame.gameOver = true;
                if (ChessGame.inCheck(color)) {
                    ChessGame.gameOverMsg = (color === 'w' ? t('chess.black_wins', '♚ Siyah kazandı (Şah Mat)') : t('chess.white_wins', '♔ Beyaz kazandı (Şah Mat)'));
                    try { if (color === 'b' && window.Lite5 && !ChessGame.isOnline()) Lite5.games.reportWin('chess'); } catch (e) {  }
                } else {
                    ChessGame.gameOverMsg = t('chess.stalemate', '🤝 Berabere (Pat)');
                }
                showNotification(t('chess.game_over', '♟️ Oyun Bitti'), ChessGame.gameOverMsg, '♟️');
            }
        }


const PgnReplay = {
    SYM: { wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙', bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟' },
    start: function () {
        const b = Array.from({ length: 8 }, () => Array(8).fill(null)), back = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
        for (let c = 0; c < 8; c++) { b[0][c] = 'b' + back[c]; b[1][c] = 'bP'; b[6][c] = 'wP'; b[7][c] = 'w' + back[c]; }
        return { b, turn: 'w', cr: { wK: 1, wQ: 1, bK: 1, bQ: 1 }, ep: null };
    },
    clone: function (s) { return { b: s.b.map(r => r.slice()), turn: s.turn, cr: Object.assign({}, s.cr), ep: s.ep }; },
    inb: (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8,
    attacked: function (s, r, c, by) {
        const b = s.b, d = by === 'w' ? 1 : -1;
        for (const dc of [-1, 1]) { const pr = r + d, pc = c + dc; if (this.inb(pr, pc) && b[pr][pc] === by + 'P') return true; }
        for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) { const x = r + dr, y = c + dc; if (this.inb(x, y) && b[x][y] === by + 'N') return true; }
        for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]]) {
            const x = r + dr, y = c + dc; if (this.inb(x, y) && b[x][y] === by + 'K') return true;
            let k = 1; for (;;) { const xx = r + dr * k, yy = c + dc * k; if (!this.inb(xx, yy)) break; const p = b[xx][yy]; if (p) { if (p[0] === by && (p[1] === 'Q' || (p[1] === 'R' && (dr === 0 || dc === 0)) || (p[1] === 'B' && dr !== 0 && dc !== 0))) return true; break; } k++; }
        }
        return false;
    },
    kingPos: function (s, color) { for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (s.b[r][c] === color + 'K') return [r, c]; return null; },
    targets: function (s, r, c) {
        const p = s.b[r][c], col = p[0], t = p[1], out = [], foe = col === 'w' ? 'b' : 'w', b = s.b;
        const add = (x, y) => { if (this.inb(x, y) && (!b[x][y] || b[x][y][0] === foe)) out.push([x, y]); };
        const slide = (ds) => ds.forEach(([dr, dc]) => { let x = r + dr, y = c + dc; while (this.inb(x, y)) { if (!b[x][y]) out.push([x, y]); else { if (b[x][y][0] === foe) out.push([x, y]); break; } x += dr; y += dc; } });
        if (t === 'P') {
            const d = col === 'w' ? -1 : 1, home = col === 'w' ? 6 : 1;
            if (this.inb(r + d, c) && !b[r + d][c]) { out.push([r + d, c]); if (r === home && !b[r + 2 * d][c]) out.push([r + 2 * d, c]); }
            for (const dc of [-1, 1]) { const x = r + d, y = c + dc; if (this.inb(x, y) && ((b[x][y] && b[x][y][0] === foe) || (s.ep && s.ep[0] === x && s.ep[1] === y))) out.push([x, y]); }
        } else if (t === 'N') [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]].forEach(([dr, dc]) => add(r + dr, c + dc));
        else if (t === 'B') slide([[-1, -1], [-1, 1], [1, -1], [1, 1]]);
        else if (t === 'R') slide([[-1, 0], [1, 0], [0, -1], [0, 1]]);
        else if (t === 'Q') slide([[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]]);
        else if (t === 'K') {
            for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (dr || dc) add(r + dr, c + dc);
            const row = col === 'w' ? 7 : 0;
            if (r === row && c === 4 && !this.attacked(s, row, 4, foe)) {
                if (s.cr[col + 'K'] && !b[row][5] && !b[row][6] && b[row][7] === col + 'R' && !this.attacked(s, row, 5, foe) && !this.attacked(s, row, 6, foe)) out.push([row, 6]);
                if (s.cr[col + 'Q'] && !b[row][3] && !b[row][2] && !b[row][1] && b[row][0] === col + 'R' && !this.attacked(s, row, 3, foe) && !this.attacked(s, row, 2, foe)) out.push([row, 2]);
            }
        }
        return out;
    },
    apply: function (s, fr, to, promo) {
        const n = this.clone(s), [r, c] = fr, [x, y] = to, p = n.b[r][c], col = p[0];
        n.ep = null;
        if (p[1] === 'P' && c !== y && !n.b[x][y]) n.b[r][y] = null;
        if (p[1] === 'P' && Math.abs(x - r) === 2) n.ep = [(r + x) / 2, c];
        if (p[1] === 'K' && Math.abs(y - c) === 2) { const row = r; if (y === 6) { n.b[row][5] = n.b[row][7]; n.b[row][7] = null; } else { n.b[row][3] = n.b[row][0]; n.b[row][0] = null; } }
        n.b[x][y] = p; n.b[r][c] = null;
        if (p[1] === 'P' && (x === 0 || x === 7)) n.b[x][y] = col + (promo || 'Q');
        if (p === 'wK') { n.cr.wK = 0; n.cr.wQ = 0; } if (p === 'bK') { n.cr.bK = 0; n.cr.bQ = 0; }
        if ((r === 7 && c === 0) || (x === 7 && y === 0)) n.cr.wQ = 0; if ((r === 7 && c === 7) || (x === 7 && y === 7)) n.cr.wK = 0;
        if ((r === 0 && c === 0) || (x === 0 && y === 0)) n.cr.bQ = 0; if ((r === 0 && c === 7) || (x === 0 && y === 7)) n.cr.bK = 0;
        n.turn = col === 'w' ? 'b' : 'w';
        return n;
    },
    legal: function (s, r, c) {
        const col = s.b[r][c][0], foe = col === 'w' ? 'b' : 'w';
        return this.targets(s, r, c).filter(([x, y]) => { const n = this.apply(s, [r, c], [x, y]); const k = this.kingPos(n, col); return k && !this.attacked(n, k[0], k[1], foe); });
    },
    san: function (s, tok) {
        let m = tok.replace(/[+#!?]+$/g, '').replace(/e\.p\.$/, '');
        const col = s.turn, row = col === 'w' ? 7 : 0;
        if (/^(O-O-O|0-0-0)$/i.test(m)) return [[row, 4], [row, 2]];
        if (/^(O-O|0-0)$/i.test(m)) return [[row, 4], [row, 6]];
        const mm = /^([KQRBN])?([a-h])?([1-8])?x?([a-h])([1-8])(?:=?([QRBN]))?$/.exec(m);
        if (!mm) return null;
        const type = mm[1] || 'P', fc = mm[2] ? mm[2].charCodeAt(0) - 97 : null, fr = mm[3] ? 8 - +mm[3] : null, tc = mm[4].charCodeAt(0) - 97, tr = 8 - +mm[5];
        const cands = [];
        for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
            if (s.b[r][c] !== col + type) continue;
            if (fc !== null && c !== fc) continue; if (fr !== null && r !== fr) continue;
            if (this.legal(s, r, c).some(([x, y]) => x === tr && y === tc)) cands.push([r, c]);
        }
        if (cands.length !== 1) return null;
        return [cands[0], [tr, tc], mm[6]];
    },
    parse: function (text) {
        let t = String(text).replace(/\r/g, '');
        const tags = {}; t.replace(/\[(\w+)\s+"([^"]*)"\]/g, (_, k, v) => { tags[k] = v; return ''; });
        t = t.replace(/\[[^\]]*\]/g, ' ').replace(/\{[^}]*\}/g, ' ').replace(/;[^\n]*/g, ' ');
        let prev; do { prev = t; t = t.replace(/\([^()]*\)/g, ' '); } while (t !== prev);
        t = t.replace(/\$\d+/g, ' ').replace(/\d+\.(\.\.)?/g, ' ');
        const toks = t.split(/\s+/).filter(x => x && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(x));
        let s = this.start(); const states = [{ s, san: '' }]; let err = null;
        for (const tok of toks) {
            const mv = this.san(s, tok);
            if (!mv) { err = tok; break; }
            s = this.apply(s, mv[0], mv[1], mv[2]); states.push({ s, san: tok, from: mv[0], to: mv[1] });
        }
        return { tags, states, err };
    },
    open: function () {
        const win = document.querySelector('.window[data-app="chess"]'); if (!win) return;
        const body = win.querySelector('.window-body');
        const ov = document.createElement('div'); ov.style.cssText = 'position:absolute;inset:0;z-index:20;background:#12161f;display:flex;flex-direction:column;overflow:auto;padding:12px;color:#ddd;font:13px system-ui,sans-serif;';
        body.style.position = 'relative'; body.appendChild(ov);
        const close = () => ov.remove();
        const input = () => {
            ov.innerHTML = `<div style="display:flex;gap:8px;margin-bottom:8px"><b style="flex:1">📂 PGN</b><button class="pg-x" style="padding:4px 10px;border:0;border-radius:6px;cursor:pointer">✕</button></div>
              <textarea class="pg-t" placeholder="1. e4 e5 2. Nf3 Nc6 ..." style="flex:1;min-height:140px;background:rgba(0,0,0,.35);color:#fff;border:1px solid rgba(255,255,255,.2);border-radius:8px;padding:8px;font:12px monospace"></textarea>
              <div style="display:flex;gap:8px;margin-top:8px"><label style="padding:6px 12px;background:rgba(255,255,255,.12);border-radius:6px;cursor:pointer">📁 ${tl('l.chess.choose_file')}<input type="file" accept=".pgn,.txt" class="pg-f" style="display:none"></label><button class="pg-go" style="padding:6px 14px;border:0;border-radius:6px;background:var(--accent-color,#00D4FF);color:#000;cursor:pointer">▶ ${tl('l.chess.replay')}</button></div><div class="pg-e" style="color:#ff9a9a;margin-top:6px"></div>`;
            ov.querySelector('.pg-x').onclick = close;
            ov.querySelector('.pg-t').addEventListener('keydown', e => e.stopPropagation());
            ov.querySelector('.pg-f').onchange = (e) => { const f = e.target.files[0]; if (f) f.text().then(tx => { ov.querySelector('.pg-t').value = tx; }); };
            ov.querySelector('.pg-go').onclick = () => {
                const g = this.parse(ov.querySelector('.pg-t').value);
                if (g.states.length < 2) { ov.querySelector('.pg-e').textContent = tl('l.chess.no_moves_found_or_pgn_could_not_be_r'); return; }
                view(g);
            };
        };
        const view = (g) => {
            let i = 0;
            const draw = () => {
                const st = g.states[i], last = st.to ? st : null;
                let sq = '';
                for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
                    const p = st.s.b[r][c], hl = last && ((last.from[0] === r && last.from[1] === c) || (last.to[0] === r && last.to[1] === c));
                    sq += `<div class="chess-sq ${(r + c) % 2 === 0 ? 'light' : 'dark'} ${hl ? 'selected' : ''}">${p ? `<span class="chess-piece ${p[0] === 'w' ? 'white-piece' : 'black-piece'}">${this.SYM[p]}</span>` : ''}</div>`;
                }
                const moves = g.states.slice(1).map((m, k) => `<span data-k="${k + 1}" style="cursor:pointer;padding:1px 4px;border-radius:4px;${k + 1 === i ? 'background:var(--accent-color,#00D4FF);color:#000' : ''}">${k % 2 === 0 ? (k / 2 + 1) + '. ' : ''}${m.san}</span>`).join(' ');
                const tg = g.tags;
                ov.innerHTML = `<div style="display:flex;gap:8px;margin-bottom:6px;align-items:center"><b style="flex:1">${tg.White || '?'} – ${tg.Black || '?'} ${tg.Result ? '(' + tg.Result + ')' : ''}</b><button class="pg-back" style="padding:4px 10px;border:0;border-radius:6px;cursor:pointer">${tl('l.chess.load')}</button><button class="pg-x" style="padding:4px 10px;border:0;border-radius:6px;cursor:pointer">✕</button></div>
                  <div style="display:flex;justify-content:center"><div class="chess-board">${sq}</div></div>
                  <div style="display:flex;gap:6px;justify-content:center;margin:8px 0">${[['⏮', 0], ['◀', -1], ['▶', 1], ['⏭', 99]].map(([l, d]) => `<button data-d="${d}" style="padding:6px 14px;border:0;border-radius:6px;cursor:pointer">${l}</button>`).join('')}</div>
                  <div style="line-height:1.9">${moves}</div>${g.err ? `<div style="color:#ffd166;margin-top:6px">⚠️ ${tl('l.chess.could_not_parse_this_move_replay_sto')}${g.err}</div>` : ''}`;
                ov.querySelector('.pg-x').onclick = close; ov.querySelector('.pg-back').onclick = input;
                ov.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const d = +b.dataset.d; i = d === 0 ? 0 : d === 99 ? g.states.length - 1 : Math.max(0, Math.min(g.states.length - 1, i + d)); draw(); });
                ov.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { i = +b.dataset.k; draw(); });
            };
            draw();
        };
        input();
    }
};
