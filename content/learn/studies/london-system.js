// The London System, as a full study: ideas, moves, a model game and a test.
// Moves are written from square to square. Explanations are our own.
export default {
  id: 'london-system',

  ideas: [
    {
      say: 'The London System is a set-up for White more than a list to memorise: a pawn on d4, the bishop out to f4 early, then e3, c3, knights to f3 and d2 and a bishop on d3. Black has many replies; your plans stay related.',
    },
    {
      line: ['d2d4', 'd7d5', 'c1f4'],
      say: 'Bring the dark-squared bishop out before playing e3. The other way round, the e3 pawn would shut it in. From f4 it watches e5 and the long path toward c7.',
      arrows: [['f4', 'c7']], marks: ['e5'],
    },
    {
      line: ['d2d4', 'd7d5', 'c1f4', 'g8f6', 'e2e3', 'c7c5', 'c2c3'],
      say: 'Pawns on c3, d4 and e3 make a pyramid. It holds d4 firmly, so ...c5 does not force you to give up the centre. The price: your game starts solidly rather than fast.',
      marks: ['c3', 'd4', 'e3'],
    },
    {
      line: ['d2d4', 'd7d5', 'c1f4', 'g8f6', 'e2e3', 'c7c5', 'c2c3', 'b8c6', 'b1d2', 'e7e6', 'g1f3', 'f8d6', 'f4g3', 'e8g8', 'f1d3'],
      say: 'The usual picture: knights on f3 and d2, bishops on d3 and g3. The d3 bishop points at h7, and e5 is the square your pieces share.',
      arrows: [['d3', 'h7'], ['f3', 'e5'], ['g3', 'e5']], marks: ['e5'],
    },
    {
      line: ['d2d4', 'd7d5', 'c1f4', 'g8f6', 'e2e3', 'c7c5', 'c2c3', 'b8c6', 'b1d2', 'e7e6', 'g1f3', 'f8d6', 'f4g3', 'e8g8', 'f1d3', 'b7b6', 'f3e5'],
      say: 'Your main plan: plant a knight on e5, support it, often with f4, and bring the queen and rooks toward the black king.',
      arrows: [['f2', 'f4'], ['d1', 'h5']], marks: ['e5'],
    },
    {
      line: ['d2d4', 'd7d5', 'c1f4', 'g8f6', 'e2e3', 'c7c5', 'c2c3', 'b8c6', 'b1d2', 'e7e6', 'g1f3', 'f8d6'],
      say: 'Black fights back with ...c5, with ...Qb6 against b2, by trading your good bishop with ...Bd6 or ...Nh5, and later with the freeing push ...e5. Watch for each of these.',
      arrows: [['d6', 'f4'], ['d8', 'b6'], ['e6', 'e5']],
    },
  ],

  moves: {
    intro: 'The main line against ...d5 and ...c5. Press Next to see each move and its reason. Side lines appear wherever another choice is worth knowing.',
    main: [
      { move: 'd2d4', say: 'Takes space in the centre, covers c5 and e5, and opens a path for the c1 bishop.', marks: ['c5', 'e5'] },
      { move: 'd7d5', say: 'Black claims an equal share of the centre and stops White from playing e4 for free.', marks: ['e4'] },
      { move: 'c1f4', say: 'The London move. The bishop gets out before e3 closes its path.', arrows: [['f4', 'c7']] },
      { move: 'g8f6', say: 'Develops and guards e4. Black keeps both ...c5 and ...Bf5 in reserve.', marks: ['e4'] },
      { move: 'e2e3', say: 'Supports d4 and opens the f1 bishop. The f4 bishop is already outside the pawn chain.', marks: ['d4'] },
      { move: 'c7c5', say: 'Black’s most active plan: attack d4 from the side.', arrows: [['c5', 'd4']] },
      { move: 'c2c3', say: 'Holds d4. If Black trades on d4, you can take back with a pawn and keep a pawn in the centre.', marks: ['d4'] },
      { move: 'b8c6', say: 'More pressure on d4, and a step toward ...e5 later.', arrows: [['c6', 'd4'], ['c6', 'e5']] },
      { move: 'b1d2', say: 'The knight develops behind the c3 pawn. It will support the other knight when that comes to f3, and keeps e4 in view.', arrows: [['d2', 'f3'], ['d2', 'e4']] },
      { move: 'e7e6', say: 'Solid. The f8 bishop can come out, while the c8 bishop stays behind e6 for now.' },
      { move: 'g1f3', say: 'Develops, and adds to your grip on d4 and e5.', arrows: [['f3', 'e5']] },
      { move: 'f8d6', say: 'Black challenges your best bishop head on.', arrows: [['d6', 'f4']] },
      { move: 'f4g3', say: 'Step back and let Black trade if they wish: after ...Bxg3, the recapture hxg3 opens the h-file for your rook.', marks: ['g3'] },
      { move: 'e8g8', say: 'The king goes to safety. Black waits to see where your pieces go.' },
      { move: 'f1d3', say: 'The bishop aims at h7 and helps to control e4. You are ready to castle.', arrows: [['d3', 'h7']] },
      { move: 'b7b6', say: 'Black prepares ...Bb7 to give the second bishop a long diagonal.' },
      { move: 'f3e5', say: 'The knight takes the key square. If Black takes it with the c6 knight, dxe5 will attack two pieces at once.', arrows: [['d4', 'e5']], marks: ['e5'] },
    ],
    sides: [
      {
        id: 'qb6', title: '5...Qb6: pressure on b2', at: 9,
        moves: [
          { move: 'd8b6', say: 'The queen attacks b2, which your bishop no longer guards.', arrows: [['b6', 'b2']] },
          { move: 'd1b3', say: 'Guards b2 and offers a queen trade.', arrows: [['b3', 'b6']] },
          { move: 'c5c4', say: 'Black gains space and chases your queen.' },
          { move: 'b3c2', say: 'The queen steps back, still guarding b2.' },
          { move: 'c8f5', say: 'It looks like a free developing move against your queen, but it is a mistake. Look at what guards the bishop.', marks: ['f5'] },
          { move: 'c2f5', say: 'Take it. The path from c2 to f5 is open.' },
          { move: 'b6b2', say: 'Black grabs b2 and attacks your rook.', arrows: [['b2', 'a1']] },
          { move: 'a1b1', say: 'The rook leaves the corner and hits the queen. Black can take c3 as well, but a bishop is worth more than the two pawns.', arrows: [['b1', 'b2']] },
        ],
      },
      {
        id: 'bf5', title: '3...Bf5: Black copies you', at: 5,
        moves: [
          { move: 'c8f5', say: 'Black also brings the bishop outside the pawn chain.' },
          { move: 'c2c4', say: 'With that bishop gone from the queen side, b7 is less well guarded. Strike at d5 at once.', marks: ['b7', 'd5'] },
          { move: 'e7e6', say: 'Supports d5.' },
          { move: 'b1c3', say: 'More pressure on d5.', arrows: [['c3', 'd5']] },
          { move: 'c7c6', say: 'Black builds a solid wall around d5.' },
          { move: 'd1b3', say: 'Hits b7, the square the bishop left.', arrows: [['b3', 'b7']] },
          { move: 'd8b6', say: 'Defends b7 and offers a trade.' },
          { move: 'c4c5', say: 'Gains space and asks the queen to decide.', arrows: [['c5', 'b6']] },
          { move: 'b6b3', say: 'Black trades queens.' },
          { move: 'a2b3', say: 'Your a-file opens for the rook, and the new b3 pawn supports c4 and the pawn on c5 stays cramping.' },
        ],
      },
      {
        id: 'g6', title: '1...Nf6 and ...g6: King’s Indian set-up', at: 1,
        moves: [
          { move: 'g8f6', say: 'Black delays ...d5 and keeps the centre flexible.' },
          { move: 'c1f4', say: 'The same bishop move works here.' },
          { move: 'g7g6', say: 'Black will put the bishop on g7, aiming along the long diagonal.', arrows: [['f8', 'g7']] },
          { move: 'e2e3', say: 'Supports d4, which that bishop will press on.', marks: ['d4'] },
          { move: 'f8g7', say: 'The bishop takes its long diagonal. It will bear on d4 once the f6 knight moves.', arrows: [['g7', 'd4']] },
          { move: 'g1f3', say: 'Develops and covers e5.' },
          { move: 'e8g8', say: 'Black castles.' },
          { move: 'f1e2', say: 'A calm square. Against ...g6, a bishop on d3 would run into the g6 pawn.', marks: ['g6'] },
          { move: 'd7d6', say: 'Black prepares ...e5 or ...c5.', marks: ['e5', 'c5'] },
          { move: 'h2h3', say: 'Gives the f4 bishop a home on h2 if ...Nh5 comes.', marks: ['h2'] },
        ],
      },
      {
        id: 'early-c5', title: '2...c5: the early strike', at: 1,
        moves: [
          { move: 'g8f6', say: 'Black develops first.' },
          { move: 'c1f4', say: 'The bishop comes out as usual.' },
          { move: 'c7c5', say: 'An immediate blow at d4.', arrows: [['c5', 'd4']] },
          { move: 'e2e3', say: 'Supports d4.' },
          { move: 'd8b6', say: 'The queen goes after b2 at once.', arrows: [['b6', 'b2']] },
          { move: 'b1c3', say: 'A bold reply that leaves b2 to be taken.' },
          { move: 'b6b2', say: 'Black accepts.' },
          { move: 'c3b5', say: 'Now the knight threatens Nc7+, attacking king and rook together.', arrows: [['b5', 'c7']] },
          { move: 'f6d5', say: 'Black guards c7. The play is very sharp; our computer judges it about level.', arrows: [['d5', 'c7']] },
        ],
      },
      {
        id: 'b6', title: '...e6 and ...b6: the model game set-up', at: 1,
        moves: [
          { move: 'g8f6', say: 'Black develops and waits.' },
          { move: 'c1f4', say: 'The London bishop comes out.' },
          { move: 'e7e6', say: 'Opens the f8 bishop.' },
          { move: 'e2e3', say: 'Supports d4.' },
          { move: 'b7b6', say: 'The other bishop will go to b7.' },
          { move: 'g1f3', say: 'Develops and covers e5.' },
          { move: 'c8b7', say: 'The bishop watches e4.', arrows: [['b7', 'e4']] },
          { move: 'h2h3', say: 'Keeps a retreat on h2 for your bishop.', marks: ['h2'] },
          { move: 'f8e7', say: 'Black gets ready to castle.' },
          { move: 'f1d3', say: 'Aims toward h7 and contests e4.', arrows: [['d3', 'h7']] },
        ],
      },
    ],
  },

  game: {
    title: 'Magnus Carlsen v Evgeny Tomashevsky',
    event: 'Wijk aan Zee, 22 January 2016',
    result: '1-0',
    intro: 'Carlsen reaches a quiet London position, takes over the e5 square and wins in 30 moves. At key moments you choose White’s move.',
    moves: [
      'd2d4', 'g8f6', 'g1f3', 'e7e6', 'c1f4', 'b7b6', 'e2e3', 'c8b7', 'h2h3', 'f8e7',
      'f1d3', 'e8g8', 'e1g1', 'c7c5', 'c2c3', 'b8c6', 'b1d2', 'd7d5', 'd1e2', 'e7d6',
      'f1e1', 'c6e7', 'a1d1', 'e7g6', 'd3g6', 'h7g6', 'f4d6', 'd8d6', 'f3e5', 'g6g5',
      'f2f4', 'g5f4', 'e1f1', 'f6d7', 'e2h5', 'd7f6', 'h5h4', 'd6d8', 'f1f4', 'f6e4',
      'd2e4', 'd8h4', 'f4h4', 'd5e4', 'd4c5', 'b6c5', 'd1d7', 'a8b8', 'b2b3', 'a7a5',
      'd7c7', 'a5a4', 'b3a4', 'b7a8', 'a4a5', 'b8b7', 'c7c5', 'b7a7', 'e5c4',
    ],
    notes: {
      0: 'A calm start that keeps many choices open.',
      5: 'Black makes room for the c8 bishop on b7.',
      8: 'A useful move: the f4 bishop now has a safe retreat on h2.',
      13: 'Black strikes at d4.',
      19: 'Black offers to trade the London bishop.',
      20: 'Carlsen develops and lets Black decide about the trade.',
      23: 'The knight attacks f4, but its trip lets White fight for full control of e5.',
      27: 'The queens are still on, and White’s knight is ready to jump in.',
      29: 'Black tries to push White back on the king side.',
      30: 'A pawn offer to open the f-file. Our computer is not convinced, but Black now has hard questions to answer.',
      32: 'Carlsen brings a rook to the f-file before taking the pawn back. Our computer prefers exf4.',
      34: 'The queen joins the attack along the fifth rank and the h-file.',
      37: 'Black lines the queen up against White’s queen, behind the f6 knight.',
      41: 'Black needs this queen trade to ease the attack.',
      45: 'Black’s queen-side pawns are now split and easier to attack.',
      57: 'Black defends along the seventh rank.',
      58: 'Black resigned here. White is two pawns ahead.',
    },
    asks: {
      4: { why: 'The London bishop comes out before e3. Here Carlsen played Nf3 first and only then Bf4.', tempting: [] },
      24: {
        why: 'Remove the knight before it causes trouble. After ...hxg6 and a bishop trade, e5 is ready for your knight.',
        tempting: [{ move: 'e3e4', why: 'It leaves the f4 bishop to the g6 knight.', reply: 'g6f4' }],
      },
      28: {
        why: 'The knight takes a strong central square and looks at g6.',
        tempting: [
          { move: 'e3e4', why: 'It simply gives Black a pawn.', reply: 'd5e4' },
          { move: 'd4c5', why: 'It lets go of the centre and brings the black queen to an active square.', reply: 'd6c5' },
        ],
      },
      38: {
        why: 'Take back with the rook: the e3 pawn keeps holding the centre and the rook joins the attack.',
        tempting: [{ move: 'e3f4', why: 'Black breaks up your centre at once.', reply: 'c5d4' }],
      },
      40: {
        why: 'Remove Black’s active knight. When the queens come off, your rooks will be the busier ones.',
        tempting: [
          { move: 'd2f3', why: 'Black trades queens and ends up with the better game.', reply: 'd8h4' },
          { move: 'g2g4', why: 'It drops your queen.', reply: 'd8h4' },
        ],
      },
      44: {
        why: 'It opens the d-file for your rook and splits Black’s pawns.',
        tempting: [
          { move: 'c3c4', why: 'It lets Black bring a rook to the d-file with gain.', reply: 'a8d8' },
          { move: 'd4d5', why: 'It just gives the pawn away.', reply: 'e6d5' },
        ],
      },
      46: {
        why: 'The rook reaches the seventh rank and ties Black’s pieces to defence.',
        tempting: [{ move: 'e5c4', why: 'It hands Black the d-file.', reply: 'f8d8' }],
      },
      48: { why: 'The b-pawn steps up to where the a2 pawn protects it, and ...c4 is stopped. Black has few useful moves left.', tempting: [] },
    },
  },

  tests: [
    {
      line: ['d2d4', 'd7d5', 'c1f4', 'g8f6', 'e2e3', 'c7c5', 'c2c3', 'b8c6', 'b1d2', 'e7e6', 'g1f3', 'f8d6', 'f4g3', 'e8g8', 'f1d3', 'b7b6', 'f3e5', 'c6e5'], say: 'Black has just taken your knight on e5.', answer: 'd4e5',
      why: 'The pawn takes back and attacks the d6 bishop and the f6 knight at once: a fork.',
      tempting: [
        { move: 'g3e5', why: 'It only trades pieces and misses the fork.', reply: 'd6e5' },
        { move: 'd3h7', why: 'The knight simply takes your bishop and nothing follows.', reply: 'f6h7' },
      ],
    },
    {
      line: ['d2d4', 'd7d5', 'c1f4', 'g8f6', 'e2e3', 'c7c5', 'c2c3', 'b8c6', 'b1d2', 'd8b6'], say: 'Black’s queen has come to b6, attacking b2.', answer: 'd1b3',
      why: 'It guards b2 and offers a queen trade, which takes the sting out of Black’s idea.',
      tempting: [
        { move: 'd2b3', why: 'Black’s pawn comes forward and hits the knight.', reply: 'c5c4' },
        { move: 'd1c1', why: 'Passive: Black trades in the centre and develops freely.', reply: 'c5d4' },
      ],
    },
    {
      line: ['d2d4', 'd7d5', 'c1f4', 'g8f6', 'e2e3', 'e7e6', 'g1f3', 'f8d6', 'f4g3', 'e8g8', 'b1d2', 'c7c5', 'c2c3', 'b8c6', 'f1d3', 'd8e7', 'f3e5', 'f6d7'],
      say: 'Your bishop points at h7. Choose your move.', answer: 'f2f4',
      why: 'Support the strong knight first, and build the attack with more pieces.',
      tempting: [{ move: 'd3h7', why: 'The sacrifice fails: the king takes, and your pieces cannot follow up.', reply: 'g8h7' }],
    },
    {
      line: ['d2d4', 'd7d5', 'c1f4', 'g8f6', 'e2e3', 'c7c5', 'c2c3', 'b8c6', 'b1d2', 'd8b6', 'd1b3', 'c5c4', 'b3c2', 'c8f5'],
      say: 'Black has just put a bishop on f5, in line with your queen.', answer: 'c2f5',
      why: 'The bishop is loose. After ...Qxb2 comes Rb1, and you keep more than Black wins back.',
      tempting: [
        { move: 'c2c1', why: 'It looks safe, but a whole bishop was on offer.', reply: 'f6h5' },
        { move: 'e3e4', why: 'It loses a pawn.', reply: 'f6e4' },
      ],
    },
    {
      line: ['d2d4', 'd7d5', 'c1f4', 'g8f6', 'e2e3', 'c7c5', 'c2c3', 'b8c6', 'b1d2', 'f6h5'], say: 'Black’s knight has jumped to h5 to chase your bishop.', answer: 'd1h5',
      why: 'The knight on h5 has no defender, and your queen sees it along the open diagonal.',
      tempting: [
        { move: 'f4g3', why: 'It moves the bishop and misses that the knight is free.', reply: 'g7g6' },
        { move: 'f4e5', why: 'It misses the free knight.', reply: 'c6e5' },
      ],
    },
    {
      line: ['d2d4', 'd7d5', 'c1f4', 'g8f6', 'e2e3', 'c8f5', 'c2c4', 'e7e6', 'b1c3', 'c7c6', 'd1b3', 'b8d7'],
      say: 'Black has just developed a knight to d7.', answer: 'b3b7',
      why: 'Nothing guards b7: the bishop has left, and the d7 knight does not cover it.',
      tempting: [{ move: 'c4d5', why: 'A natural trade, but it lets the chance on b7 slip.', reply: 'f6d5' }],
    },
    {
      line: ['d2d4', 'd7d5', 'c1f4', 'g8f6', 'e2e3', 'c7c5', 'c2c3', 'b8c6', 'b1d2', 'e7e6', 'g1f3', 'f8d6', 'f4g3', 'e8g8', 'f1d3', 'b7b6', 'f3e5', 'f6e4'], say: 'Black’s knight has jumped into e4.', answer: 'e5c6',
      why: 'Your knight takes the c6 knight and attacks the queen at the same time. You come out well ahead.',
      tempting: [
        { move: 'd3e4', why: 'Black takes on e5 and the big chance is gone.', reply: 'd6e5' },
        { move: 'd2e4', why: 'Still pleasant, but taking on e5 keeps Black in the game.', reply: 'd6e5' },
      ],
    },
    {
      line: ['d2d4', 'd7d5', 'c1f4', 'g8f6', 'e2e3', 'c7c5', 'c2c3', 'b8c6', 'b1d2', 'e7e6', 'g1f3', 'f8d6', 'f4g3', 'd6g3'], say: 'Black has just taken your bishop on g3.', answer: 'h2g3',
      why: 'Taking toward the centre keeps your pawns sound and opens the h-file for your rook.',
      tempting: [{ move: 'f2g3', why: 'It loosens the e3 pawn, and Black gains space with ...c4.', reply: 'c5c4' }],
    },
  ],
};
