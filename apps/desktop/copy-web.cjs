/** Puts the built pages next to the shell, where both the app and the packager expect them. */
const { cpSync, rmSync } = require('node:fs')
const { join } = require('node:path')
rmSync(join(__dirname, 'web'), { recursive: true, force: true })
cpSync(join(__dirname, '../../packages/app/dist'), join(__dirname, 'web'), { recursive: true })
