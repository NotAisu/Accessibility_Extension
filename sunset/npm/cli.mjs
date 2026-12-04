#!/usr/bin/env node
// allyproof was renamed to allyward. This final version only says so: on stderr, so an MCP client's stdio channel
// stays clean, and with exit code 1, so a CI job or a commit hook fails instead of passing with no Check.
import { readFileSync } from 'node:fs';

process.stderr.write(readFileSync(new URL('./notice.txt', import.meta.url), 'utf-8'));
process.exitCode = 1;
