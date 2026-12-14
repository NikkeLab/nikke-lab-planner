import { chooseTeams } from './planner.ts';

const teams = Array.from({ length: 5 }, (_, i) => ({
  team: Array.from({ length: 5 }, (_, j) => 'unit-' + (i * 5 + j)),
  target: 'challenge-180s',
  mean: 100 - i,
}));
// This single high score uses one member from each of the other teams.
const tempting = { team: teams.map(row => row.team[0]), target: 'challenge-180s', mean: 160 };
const [best] = chooseTeams([tempting, ...teams], 5);
console.log(best?.mean, best?.rows.map(row => row.team)); // 490, 25 distinct units
