const shotRepo = 'nba-shot-analytics';
const portfolio = 'portfolio/blob/main/';
const studies = {
  'nfl-run-the-ball': [
    'Should Seattle have handed the ball to Marshawn Lynch?',
    'Compare the two plans that include a pass. How much does the order matter?',
    'Set pass turnover risk to 2%. Which plan leads now?',
    'Give Seattle a fourth-down snap after every pair of inbounds stops. Where do three runs finish?',
    'run-the-ball',
    'Analysis',
  ],
  'nba-statistical-twins': [
    '',
    'Compare Curry and Quickley on assists per 36 minutes and the share of shots from three.',
    'Choose another match. In Compare all eight stats, which percentile gap is largest?',
    'Open Ranking checks. How many players appear in both the odd-game and even-game top five?',
    portfolio + 'public/twins-source/assets/model.js',
    'Matching code',
  ],
  'nba-economics': [
    'Who contributed more than expected for their salary?',
    'Where does Luka Doncic fall on the 2025–26 salary curve?',
    'Under Contribution, switch between LEBRON · rate and Estimated wins (WAR). Is Luka above the curve on both?',
    'Check League coverage. How many eligible records went unmatched? Contract rules also affect pay.',
    'basketball-econ#comparing-salary-and-contribution',
    'Methods',
  ],
  'nba-draft-success': [
    'How much did earlier picks produce in their first four seasons?',
    'At pick 41, compare the observed median (0.47 wins above replacement) with the modeled mean (1.86).',
    'Inspect Saben Lee’s four seasons. He went 38th. How close did he come to 1.86 WAR?',
    'Set Draft pick to 5. How far apart are the median and modeled mean there?',
    portfolio + 'src/prepared-projects/nba-draft-success.json',
    'Page data',
  ],
  'nba-shot-selection-analytics': [
    'Where might a different shot mix earn more points per game?',
    'Start at 0% and look at LeBron’s recorded shots.',
    'In Shot movement, try 10% and 25%. Compare the share requested with the share moved.',
    'How does the estimated gain change? The score stays fixed because it always tests a shift of up to 25%.',
    shotRepo + '#nba-shot-selection-location-edition',
    'Study notes',
  ],
  'nba-player-comparison': [
    'Each player sets their own baseline. A larger estimated gain doesn’t mean a better shooter.',
    'Choose LeBron James and Stephen Curry in 2025–26. Compare the courts at 0%.',
    'Choose Shot movement and try 10%. Where does each player gain or lose attempts?',
    'Once both players load, compare extra points per game and the 90% ranges. Check each player’s evidence label.',
    shotRepo + '#two-player-comparison',
    'Study notes',
  ],
  'nba-trade-lab': [
    'What would each team still need from this deal?',
    'In Trade Finder, choose a player and set a goal. Compare each team’s margin with keeping its roster.',
    'Open Why This Offer? to check the minutes and salary assumptions. Choose Edit Trade, then Pin offer.',
    'Change a player or minimum. Compare both teams with the pinned trade. Use Undo to go back.',
    portfolio + 'scripts/forecast-trade-lab.py',
    'Forecast code',
  ],
  'nfl-qbs-re-evaluated': [
    '',
    'Open View exact values for 2023. Who has the higher deep accuracy percentile, Mahomes or Allen?',
    'Check Values & sources. Higher percentiles are better. For ESPN’s preseason arm strength and processing ranks, first is best.',
    'Open Season stats, then Values & sample sizes. Which passer had more included throws?',
    'nfl-qb-eval#methods-and-limitations',
    'Methods',
  ],
  'tennis-point-phases': [
    'Where do players win and lose points?',
    'In All recorded matches, how often did Mannarino win points ending on the return?',
    'Under When serving, how many of the 1,215 points that reached the return continued to Serve +1?',
    'Switch to Break points. How many chances remain? Check what the records leave out.',
    portfolio + 'src/lib/tennis-profile-renderer.mjs',
    'Chart calculations',
  ],
  'tennis-shots-and-errors': [
    '',
    'Compare Djokovic and Alcaraz in the 2023 Wimbledon final.',
    'Under How shots are counted, toggle Count the final miss. Compare the winner and error averages.',
    'In that final, open Explore 334 charted points. Trace one rally from serve to finish.',
    'portfolio/tree/main/public/projects/tennis-shots-and-errors/scripts',
    'Data scripts',
  ],
};
const edits = [
  [
    'These estimates assume the player can get the new shots and keep the same shooting ability. They do not show that moving shots would cause extra points in a real game. The model leaves out defense, fatigue, passing, shot creation, shot-clock pressure, and game situation.',
    'The model assumes the player can get those shots and keep the same ability. Actual gains depend on defense, fatigue, passing, shot creation, the clock and game situation.',
  ],
  [
    'Ranges cover the middle 90% of this model’s estimates. They do not cover all real-game uncertainty or measure a head-to-head advantage.',
    'Ranges show the middle 90% of estimates. They can’t predict a head-to-head advantage.',
  ],
  [
    'This score is not a league ranking or a rating of the whole player. It stays fixed as you move the slider.',
    'The score measures shot selection alone. It always tests a shift of up to 25%.',
  ],
  [
    'Each dot is a player. Above the line means more contribution than the league estimate at that salary. Below means less.',
    'Each dot is a player. Above the line means more impact than expected at that salary.',
  ],
  [
    'Earlier picks tend to deliver more wins. Draft position is less tied to impact per possession.',
    'Earlier picks tend to add more wins. The link weakens for impact per possession.',
  ],
  [
    'Compare one package with keeping both rosters for the remaining regular season. Team goals are editable examples, never reported intent.',
    'Compare the deal with keeping both rosters through the regular season. You set the goals.',
  ],

  [
    'We evaluate draft classes retrospectively. The 2019 class’s four-season window ends in 2022–23, so these outcomes were unavailable on 2020 draft night.',
    'The 2019 class finished its fourth season in 2022–23. Teams drafting in 2020 couldn’t know those results.',
  ],
  [
    'We compare a constant baseline, straight line and modest curve on held-out players, favoring simpler fits when errors are close. Contract rules constrain pay, so the result describes association.',
    'We test a constant, a line and a curve on held-out players. When errors are close, we choose the simpler fit. Contract rules also shape salaries.',
  ],
  [
    'We analyze 1,507 player-seasons from 2021–22 through 2025–26, fitting each season separately. Players need 250 included attempts across 20 games. We exclude shots outside the half-court boundary.',
    'We fit each season separately from 2021–22 through 2025–26. The 1,507 player-seasons each cover at least 20 games and 250 attempts inside half court.',
  ],
  [
    'Move the slider to see how the shot mix and estimated points change.',
    'Move the slider to shift shots and estimate the change in points per game.',
  ],
  [
    'Both players use the same court geometry and make-chance colors. Shot movement uses one bubble-area scale across both players for the selected setting.',
    'Both courts use the same colors for make probability and the same bubble scale at the selected setting.',
  ],
  [
    'We use charted points with enough detail to identify the sequence and result. Coverage counts retain omitted points and excluded match records. Unclear notation stays unknown rather than becoming a loss or an absent stage.',
    'We count points with a clear sequence and result. Coverage includes omissions and excluded matches. Unclear entries stay unknown.',
  ],
  [
    'For each share, we average the player’s percentage across games. A four-point hold, a long deuce game and a tiebreak each count once.',
    'We average each player’s percentages across games. A four-point hold and a tiebreak carry equal weight.',
  ],
  [
    'A swap improves a slot only when exercised. It never adds a pick.',
    'Exercising a swap can improve a slot without adding a pick.',
  ],
  [
    'The profile combines five regular-season outcomes with ESPN preseason ranks for arm strength and processing.',
    'Five measures use season results. ESPN supplies preseason ranks for arm strength and processing.',
  ],
];
export function studyPage(input, slug) {
  const [lead, a, b, c, repo, label] = studies[slug];
  const help =
    slug === 'nba-shot-selection-analytics'
      ? '<a href="#how-to-use-it">Full instructions</a>'
      : slug === 'nba-draft-success'
        ? '<a href="#std-method">How the model works</a>'
        : '';
  const guide =
    '<div class="study-route"><details><summary>Try it in 5–10 minutes</summary><ol><li>' +
    [a, b, c].join('</li><li>') +
    '</li></ol>' +
    help +
    '</details><a href="https://github.com/nanu731/' +
    repo +
    '">' +
    label +
    ' on GitHub</a>' +
    (slug === 'nba-draft-success'
      ? '<small>The analysis repo is private.</small>'
      : '') +
    '</div>';
  let page = input;
  const intro =
    /<h1\b[^>]*>[\s\S]*?<\/h1>(?:<a class="std-guide-jump".*?<\/a>)?(?:<p>[^<]*<\/p>)?/;
  page = page.replace(
    intro,
    (match) =>
      match
        .replace(/<a class="std-guide-jump".*?<\/a>/, '')
        .replace(/<p>[^<]*<\/p>$/, '') +
      (lead ? '<p class="study-lead">' + lead + '</p>' : '') +
      guide,
  );
  if (slug === 'nba-player-comparison') {
    let seen = false;
    page = page.replace(
      /<p class="disclaimer"[^>]*>These estimates assume[^<]+<\/p>/g,
      (paragraph) => {
        if (seen) return '';
        seen = true;
        return paragraph;
      },
    );
  }
  for (const [before, after] of edits) page = page.replaceAll(before, after);
  if (!page.includes('class="study-route"')) throw Error(slug);
  return page;
}
// The release embeds the same tennis prose in its first render and in the
// interactive viewer. Keep both versions consistent on every player change.
export function tennisCopy(source) {
  return source
    .replace(
      /(all included points\.) Included break points: ([^<]+?unclear ending type\.)<\/p>/,
      '$1</p><details><summary>Break points and missing records</summary><p>$2</p></details>',
    )
    .replace(
      /Each included point appears once\. Selected-player wins and losses use all [^<]*? points\./,
      'Each point counts once, as a win or loss for the selected player.',
    )
    .replaceAll(
      'The included percentage does not measure career or complete tournament coverage.',
      'Coverage applies only to these records.',
    )
    .replaceAll(
      'Missing point details may change the apparent pattern of endings.',
      'Missing details can change the pattern.',
    )
    .replaceAll(
      'Break points describe only the included break-point chances, not all points or proven clutch ability.',
      'These chances alone can’t establish clutch ability.',
    )
    .replaceAll(
      'The stage names the final recorded action by either player, not the shot that caused the result. Wins and losses belong to the selected player.',
      'The stage marks either player’s last recorded action. It doesn’t explain why the point ended.',
    )
    .replaceAll(
      'Win % of points ending here uses this player’s wins out of wins plus losses at that ending stage. The bars use all included points in the current selection, including when a stage shows zero. The win rates below use only points that reached each stage.',
      'Bars show shares of all included points. Win % counts only points ending at that stage.',
    )
    .replaceAll(
      'One point can reach several stages; these percentages overlap.',
      'A point can reach several stages, so shares overlap.',
    )
    .replaceAll(
      'uses only the reached points shown in each row, separately for serving and receiving. This describes the shared point; it does not assign the action to the selected player.',
      'counts only points that got that far. Either player could have hit the shot.',
    )
    .replaceAll(
      'describe the final action and who made it, relative to the selected player. Each percentage is out of the displayed count of ',
      'show who hit the last shot. Percentages use only ',
    )
    .replaceAll(
      'ending at that stage, not all points. Player point wins/losses describe the result, not who caused it.',
      'ending at that stage. The outcome alone can’t tell us who caused it.',
    );
}
