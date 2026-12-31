import { defineConfig, type Plugin } from 'vite';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import dts from 'vite-plugin-dts';
import banner from 'vite-plugin-banner';
import autoprefixer from 'autoprefixer';

// The styles are part of the JavaScript, also ship them as a file
function cssFile(): Plugin {
	return {
		name: 'css-file',
		apply: 'build',
		closeBundle() {
			copyFileSync('src/bootstrap-notify.css', 'dist/bootstrap-notify.css');
		}
	};
}

// The UMD build exports the class itself, so CommonJS needs its own type definitions
function writeCommonJsTypes() {
	for (const file of ['Types/NotifyOptions', 'Interfaces/NotifyContent', 'bootstrap-notify']) {
		let types = readFileSync(`dist/${file}.d.ts`, 'utf8').replace(/(from '\.[^']+)\.ts'/g, "$1.cjs'");

		if (file === 'bootstrap-notify') {
			types = types.replace('export default class Notify', 'declare class Notify') + '\nexport = Notify;\n';
		}
		writeFileSync(`dist/${file}.d.cts`, types);
	}
}

export default defineConfig({
	plugins: [
		cssFile(),
		dts({ include: ['src', 'globals.d.ts'], afterBuild: writeCommonJsTypes }),
		banner(`/*
* Project: Bootstrap Notify = v${process.env.npm_package_version}
* Description: Turns standard Bootstrap toasts into "Growl-like" notifications.
* Author: Mouse0270 aka Robert McIntosh
* Fork by w8tcha
* License: MIT License
* Website: https://w8tcha.github.io/bootstrap-notify/
*/`)
	],
	css: {
		postcss: {
			plugins: [
				autoprefixer({}) // add options if needed
			],
		}
	},
	build: {
		lib: {
			// Could also be a dictionary or array of multiple entry points
			entry: './src/bootstrap-notify.ts',
			name: 'Notify',
			// the proper extensions will be added
			fileName: 'bootstrap-notify',
			formats: ['es', 'iife', 'umd']
		},
		rollupOptions: {
			external: ['bootstrap'],
			output: {
				globals: {
					bootstrap: 'bootstrap'
				}
			}
		},
		sourcemap: true
	}
});