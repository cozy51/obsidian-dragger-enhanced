// Version sync check for Obsidian plugin releases.
// Ensures package.json, manifest.json and versions.json agree on the current version,
// and that the release tag (optional argument, `1.0.0` or `v1.0.0`) names the same one.
import fs from 'node:fs';

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const manifest = JSON.parse(fs.readFileSync('manifest.json', 'utf8'));
const versions = JSON.parse(fs.readFileSync('versions.json', 'utf8'));

const errors = [];
if (pkg.version !== manifest.version) {
    errors.push(`package.json version ${pkg.version} != manifest.json version ${manifest.version}`);
}
const tag = process.argv[2];
if (tag !== undefined && tag.replace(/^v/, '') !== manifest.version) {
    errors.push(`tag ${tag} != manifest.json version ${manifest.version}`);
}
if (versions[manifest.version] !== manifest.minAppVersion) {
    errors.push(
        `versions.json does not give ${manifest.version} the manifest's minAppVersion ${manifest.minAppVersion}`,
    );
}
if (!(pkg.version in versions)) {
    errors.push(`versions.json missing entry for version ${pkg.version}`);
}
if (Object.keys(versions).length === 0) {
    errors.push('versions.json is empty');
}

if (errors.length > 0) {
    console.error(`Version sync check failed:\n${errors.join('\n')}`);
    process.exit(1);
}

console.log(`Version sync check passed: ${pkg.version} (package.json / manifest.json / versions.json)`);
