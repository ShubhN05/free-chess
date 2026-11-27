const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';

export default {
  id: 'titles',
  watch: [
    { fen: START, say: 'FIDE, the world chess federation, gives titles to strong players. A title is normally kept for life.' },
    {
      fen: START,
      say: 'Grandmaster (GM) is the highest. It usually needs a rating of 2500 at some time, plus norms: very strong tournament results.',
    },
    { fen: START, say: 'International Master (IM) usually needs a rating of 2400, plus norms.' },
    { fen: START, say: 'FIDE Master (FM) can be earned with a rating of 2300, and Candidate Master (CM) with 2200.' },
    { fen: START, say: 'Women can earn all of these. There are also women’s titles: WGM, WIM, WFM and WCM.' },
    { fen: START, say: 'Woman Grandmaster usually needs 2300 and Woman International Master 2200, plus norms.' },
    { fen: START, say: 'Woman FIDE Master needs 2100 and Woman Candidate Master 2000.' },
    { fen: START, say: 'Some championships also award titles directly, under their own conditions.' },
  ],
  tries: [],
  checks: [
    {
      question: 'Which of these titles is the highest?',
      choices: ['Grandmaster', 'FIDE Master', 'Candidate Master'],
      answer: 0,
      explain: 'GM is above IM, FM and CM.',
    },
    {
      question: 'Which rating earns the FIDE Master title?',
      choices: ['2300', '2000', '2500'],
      answer: 0,
      explain: 'FM can be earned with a rating of 2300.',
    },
    {
      question: 'Can a woman become a Grandmaster?',
      choices: ['Yes', 'No, only Woman Grandmaster'],
      answer: 0,
      explain: 'All titles are open to women; the women’s titles are extra ones.',
    },
  ],
};
