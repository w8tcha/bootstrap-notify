// Runs the tests and writes the line coverage to the badge which is shown in the README.
// With --check the badge is not changed, instead it fails if the badge is outdated.
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const badge = new URL('../.github/badges/coverage.svg', import.meta.url);

execSync('npx vitest run --coverage', { stdio: 'inherit' });

const summary = JSON.parse(readFileSync(new URL('../coverage/coverage-summary.json', import.meta.url), 'utf8'));
const percent = Math.floor(summary.total.lines.pct);

if (process.argv.includes('--check')) {
	const current = Number(readFileSync(badge, 'utf8').match(/coverage: (\d+)%/)[1]);

	// Browser versions can differ slightly
	if (Math.abs(current - percent) > 1) {
		console.error(`The coverage badge shows ${current}%, but it is ${percent}%. Run "npm run coverage" and commit the badge.`);
		process.exit(1);
	}
} else {
	const color = percent >= 90 ? '#4c1' : percent >= 75 ? '#dfb317' : '#e05d44';

	writeFileSync(badge, `<svg xmlns="http://www.w3.org/2000/svg" width="104" height="20" role="img" aria-label="coverage: ${percent}%">
	<title>coverage: ${percent}%</title>
	<rect width="61" height="20" fill="#555"/>
	<rect x="61" width="43" height="20" fill="${color}"/>
	<g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11">
		<text x="30.5" y="14">coverage</text>
		<text x="82.5" y="14">${percent}%</text>
	</g>
</svg>
`);
	console.log(`Coverage badge updated: ${percent}%`);
}
