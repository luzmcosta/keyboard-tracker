#!/usr/bin/env node

/**
 * Comprehensive Pre-Commit Check Script
 * Runs all quality, security, and validation checks before allowing commits
 *
 * Usage: node scripts/pre-commit-check.js
 * Exit codes: 0 = success, 1 = failure (blocks commit)
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

class PreCommitChecker {
    constructor() {
        this.checks = [];
        this.passed = 0;
        this.failed = 0;
        this.warnings = [];
        this.startTime = Date.now();
    }

    /**
     * Run a shell command and return result
     * @param {string} command - Command to execute
     * @param {boolean} allowFailure - Whether to continue on failure
     * @returns {Object} - {success: boolean, output: string, error: string}
     */
    runCommand(command, allowFailure = false) {
        try {
            const output = execSync(command, {
                encoding: 'utf8',
                stdio: 'pipe',
                cwd: process.cwd()
            });
            return { success: true, output: output.trim(), error: null };
        } catch (error) {
            if (!allowFailure) {
                return { success: false, output: '', error: error.message };
            }
            return { success: false, output: error.stdout || '', error: error.message };
        }
    }

    /**
     * Log a check result
     * @param {string} name - Check name
     * @param {boolean} passed - Whether check passed
     * @param {string} details - Additional details
     * @param {boolean} isWarning - Whether this is just a warning
     */
    logCheck(name, passed, details = '', isWarning = false) {
        const icon = passed ? '✅' : (isWarning ? '⚠️' : '❌');
        const status = passed ? 'PASS' : (isWarning ? 'WARN' : 'FAIL');

        console.log(`${icon} ${name}: ${status}`);
        if (details) {
            console.log(`   ${details}`);
        }

        if (isWarning) {
            this.warnings.push(`${name}: ${details}`);
        } else if (passed) {
            this.passed++;
        } else {
            this.failed++;
        }
    }

    /**
     * Check JavaScript syntax for all source files
     */
    async checkCodeQuality() {
        console.log('\n🔍 CODE QUALITY & LINTING');
        console.log('=' .repeat(50));

        // Check JavaScript syntax
        const jsFiles = this.runCommand('find . -name "*.js" -not -path "./node_modules/*"');
        if (jsFiles.success) {
            const files = jsFiles.output.split('\n').filter(f => f.trim());
            let syntaxErrors = 0;

            for (const file of files) {
                const check = this.runCommand(`node -c "${file}"`, true);
                if (!check.success) {
                    syntaxErrors++;
                    this.logCheck(`Syntax check: ${file}`, false, check.error);
                }
            }

            if (syntaxErrors === 0) {
                this.logCheck('JavaScript Syntax', true, `${files.length} files validated`);
            }
        }

        // Check for TODO/FIXME comments
        const todoCheck = this.runCommand('grep -r "TODO\\|FIXME\\|HACK\\|XXX" --include="*.js" --include="*.md" --exclude-dir=node_modules . | wc -l', true);
        const todoCount = parseInt(todoCheck.output) || 0;

        if (todoCount === 0) {
            this.logCheck('TODO/FIXME Comments', true, 'No unresolved comments found');
        } else {
            this.logCheck('TODO/FIXME Comments', false, `${todoCount} unresolved comments found`, true);
        }
    }

    /**
     * Check git status and staged files
     */
    async checkGitStatus() {
        console.log('\n📝 GIT & VERSION CONTROL');
        console.log('=' .repeat(50));

        // Check if we're in a git repository
        const gitCheck = this.runCommand('git rev-parse --git-dir', true);
        if (!gitCheck.success) {
            this.logCheck('Git Repository', false, 'Not in a git repository');
            return;
        }

        // Check staged files
        const stagedFiles = this.runCommand('git diff --cached --name-only');
        if (stagedFiles.success) {
            const files = stagedFiles.output.split('\n').filter(f => f.trim());
            if (files.length === 0) {
                this.logCheck('Staged Files', false, 'No files staged for commit');
                return;
            }
            this.logCheck('Staged Files', true, `${files.length} files ready for commit`);

            // Check for sensitive files
            const sensitivePatterns = ['.env', '.key', '.pem', '.log', '.db', 'node_modules'];
            const sensitiveFiles = files.filter(file =>
                sensitivePatterns.some(pattern => file.includes(pattern))
            );

            if (sensitiveFiles.length === 0) {
                this.logCheck('Sensitive Files', true, 'No sensitive files in staging area');
            } else {
                this.logCheck('Sensitive Files', false, `Found: ${sensitiveFiles.join(', ')}`);
            }
        }
    }

    /**
     * Check documentation completeness
     */
    async checkDocumentation() {
        console.log('\n📚 DOCUMENTATION QUALITY');
        console.log('=' .repeat(50));

        // Check for required documentation files
        const requiredDocs = ['README.md', 'SECURITY.md'];
        for (const doc of requiredDocs) {
            if (fs.existsSync(doc)) {
                const stats = fs.statSync(doc);
                const sizeKB = Math.round(stats.size / 1024);
                this.logCheck(`Documentation: ${doc}`, true, `${sizeKB}KB - Last modified: ${stats.mtime.toLocaleDateString()}`);
            } else {
                this.logCheck(`Documentation: ${doc}`, false, 'File missing');
            }
        }

        // Check for documentation TODOs
        const docTodos = this.runCommand('grep -n "TODO\\|FIXME\\|xxx\\|XXX" README.md SECURITY.md 2>/dev/null | wc -l', true);
        const todoCount = parseInt(docTodos.output) || 0;

        if (todoCount === 0) {
            this.logCheck('Documentation TODOs', true, 'No unresolved TODOs in documentation');
        } else {
            this.logCheck('Documentation TODOs', false, `${todoCount} TODOs found in documentation`, true);
        }
    }

    /**
     * Check package.json and dependencies
     */
    async checkDependencies() {
        console.log('\n📦 DEPENDENCIES & SECURITY');
        console.log('=' .repeat(50));

        // Security audit
        const auditCheck = this.runCommand('npm audit --audit-level=moderate', true);
        if (auditCheck.success) {
            this.logCheck('Security Vulnerabilities', true, 'No vulnerabilities found');
        } else {
            const vulnerabilities = auditCheck.error.includes('vulnerabilities') ?
                auditCheck.error.match(/(\d+) vulnerabilities?/)?.[1] || 'unknown' : '0';
            this.logCheck('Security Vulnerabilities', false, `${vulnerabilities} vulnerabilities found`);
        }

        // Check for outdated dependencies
        const outdatedCheck = this.runCommand('npm outdated --json', true);
        if (outdatedCheck.success && outdatedCheck.output.trim()) {
            try {
                const outdated = JSON.parse(outdatedCheck.output);
                const count = Object.keys(outdated).length;
                this.logCheck('Outdated Dependencies', true, `${count} packages have updates available`, true);
            } catch (e) {
                this.logCheck('Outdated Dependencies', true, 'Dependencies up to date');
            }
        } else {
            this.logCheck('Outdated Dependencies', true, 'Dependencies up to date');
        }

        // Run security check script if it exists
        if (fs.existsSync('scripts/security-check.js')) {
            const securityCheck = this.runCommand('npm run security-check', true);
            this.logCheck('Security Framework', securityCheck.success,
                securityCheck.success ? 'All security checks passed' : 'Security issues found');
        }
    }

    /**
     * Check file structure and permissions
     */
    async checkFileStructure() {
        console.log('\n📁 FILE STRUCTURE & PERMISSIONS');
        console.log('=' .repeat(50));

        // Check for sensitive files that shouldn't be committed
        const sensitiveCheck = this.runCommand('find . -name "*.key" -o -name "*.pem" -o -name "*.env" -o -name "*.log" -o -name "*.db" | grep -v node_modules', true);

        if (!sensitiveCheck.output.trim()) {
            this.logCheck('Sensitive Files', true, 'No sensitive files found in working directory');
        } else {
            const files = sensitiveCheck.output.split('\n').filter(f => f.trim());
            this.logCheck('Sensitive Files', false, `Found: ${files.join(', ')}`, true);
        }

        // Check project structure
        const requiredDirs = ['src', 'assets', 'scripts'];
        const requiredFiles = ['package.json', '.gitignore'];

        let structureValid = true;
        for (const dir of requiredDirs) {
            if (!fs.existsSync(dir)) {
                this.logCheck(`Directory: ${dir}`, false, 'Missing required directory');
                structureValid = false;
            }
        }

        for (const file of requiredFiles) {
            if (!fs.existsSync(file)) {
                this.logCheck(`File: ${file}`, false, 'Missing required file');
                structureValid = false;
            }
        }

        if (structureValid) {
            this.logCheck('Project Structure', true, 'All required files and directories present');
        }
    }

    /**
     * Run integration tests
     */
    async checkIntegration() {
        console.log('\n🧪 INTEGRATION TESTING');
        console.log('=' .repeat(50));

        // Final security check
        if (fs.existsSync('scripts/security-check.js')) {
            const finalCheck = this.runCommand('node scripts/security-check.js', true);
            this.logCheck('Final Security Check', finalCheck.success,
                finalCheck.success ? 'All systems operational' : 'Integration issues detected');
        }

        // Package.json validation
        try {
            const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
            const hasRequired = pkg.name && pkg.version && pkg.description && pkg.main;
            this.logCheck('Package.json Validation', hasRequired,
                hasRequired ? `${pkg.name} v${pkg.version}` : 'Missing required fields');
        } catch (error) {
            this.logCheck('Package.json Validation', false, 'Invalid JSON format');
        }
    }

    /**
     * Generate final report
     */
    generateReport() {
        const duration = ((Date.now() - this.startTime) / 1000).toFixed(2);
        const total = this.passed + this.failed;

        console.log('\n🎯 FINAL REPORT');
        console.log('=' .repeat(50));
        console.log(`✅ Passed: ${this.passed}`);
        console.log(`❌ Failed: ${this.failed}`);
        console.log(`⚠️  Warnings: ${this.warnings.length}`);
        console.log(`⏱️  Duration: ${duration}s`);

        if (this.warnings.length > 0) {
            console.log('\n⚠️  WARNINGS:');
            this.warnings.forEach(warning => console.log(`   • ${warning}`));
        }

        if (this.failed === 0) {
            console.log('\n🚀 ALL CHECKS PASSED - READY TO COMMIT!');
            console.log('\nFiles ready for commit. Run: git commit -m "your message"');
            return true;
        } else {
            console.log('\n🛑 COMMIT BLOCKED - PLEASE FIX ISSUES ABOVE');
            console.log('\nFix the failed checks before committing.');
            return false;
        }
    }

    /**
     * Run all checks
     */
    async runAllChecks() {
        console.log('🔒 COMPREHENSIVE PRE-COMMIT CHECKS');
        console.log('=' .repeat(50));
        console.log(`📅 ${new Date().toLocaleString()}`);
        console.log(`📂 ${process.cwd()}`);

        await this.checkCodeQuality();
        await this.checkGitStatus();
        await this.checkDocumentation();
        await this.checkDependencies();
        await this.checkFileStructure();
        await this.checkIntegration();

        return this.generateReport();
    }
}

// Run checks if called directly
if (require.main === module) {
    const checker = new PreCommitChecker();
    checker.runAllChecks().then(success => {
        process.exit(success ? 0 : 1);
    }).catch(error => {
        console.error('❌ Pre-commit check failed:', error);
        process.exit(1);
    });
}

module.exports = PreCommitChecker;
