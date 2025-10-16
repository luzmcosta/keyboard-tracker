#!/usr/bin/env node

/**
 * Commit Message Validation Script
 * Validates commit messages against conventional commit standards
 *
 * Usage: node scripts/commit-msg-check.js <commit-msg-file>
 * Exit codes: 0 = valid, 1 = invalid (blocks commit)
 */

const fs = require('fs');
const path = require('path');

class CommitMessageValidator {
    constructor() {
        // Conventional commit types based on project requirements
        this.validTypes = [
            'feat',     // New feature
            'fix',      // Bug fix
            'refactor', // Code change that neither fixes bug nor adds feature
            'docs',     // Documentation only changes
            'style',    // Changes that don't affect meaning (white-space, formatting, etc)
            'test',     // Adding missing tests or correcting existing tests
            'chore',    // Changes to build process or auxiliary tools
            'perf',     // Performance improvements
            'ci',       // Changes to CI configuration files and scripts
            'build',    // Changes that affect the build system or external dependencies
            'security', // Security-related changes
            'revert'    // Reverts a previous commit
        ];

        // Valid scopes for this keyboard tracker project
        this.validScopes = [
            'core',        // Core application functionality
            'ui',          // User interface changes
            'security',    // Security-related changes
            'docs',        // Documentation changes
            'config',      // Configuration changes
            'deps',        // Dependency changes
            'build',       // Build system changes
            'test',        // Testing changes
            'tracking',    // Keyboard tracking functionality
            'analytics',   // Analytics and reporting
            'database',    // Database/storage changes
            'permissions', // File permissions and access control
            'hooks',       // Git hooks and automation
            'scripts'      // Build/utility scripts
        ];

        this.errors = [];
        this.warnings = [];
    }

    /**
     * Validate commit message format and content
     * @param {string} message - Full commit message
     * @returns {boolean} - True if valid, false if invalid
     */
    validateCommitMessage(message) {
        if (!message || typeof message !== 'string') {
            this.errors.push('Commit message is empty or invalid');
            return false;
        }

        const lines = message.trim().split('\n');
        const subjectLine = lines[0];

        // Validate subject line
        if (!this.validateSubjectLine(subjectLine)) {
            return false;
        }

        // Validate overall structure if multi-line
        if (lines.length > 1) {
            this.validateMessageStructure(lines);
        }

        // Check for common anti-patterns
        this.checkAntiPatterns(message);

        return this.errors.length === 0;
    }

    /**
     * Validate the subject line format
     * @param {string} subject - Subject line of commit
     * @returns {boolean} - True if valid
     */
    validateSubjectLine(subject) {
        // Check length (≤ 50 characters as per guidelines)
        if (subject.length > 50) {
            this.errors.push(`Subject line too long: ${subject.length} chars (max 50)`);
            return false;
        }

        if (subject.length < 10) {
            this.warnings.push(`Subject line is quite short: ${subject.length} chars`);
        }

        // Check conventional commit format: type(scope): description
        const conventionalRegex = /^(\w+)(\(.+\))?: .+/;
        if (!conventionalRegex.test(subject)) {
            this.errors.push('Subject line must follow format: type(scope): description');
            return false;
        }

        // Extract and validate type and scope
        const typeMatch = subject.match(/^(\w+)/);
        const scopeMatch = subject.match(/\(([^)]+)\)/);

        if (typeMatch) {
            const type = typeMatch[1];
            if (!this.validTypes.includes(type)) {
                this.errors.push(`Invalid commit type '${type}'. Valid types: ${this.validTypes.join(', ')}`);
                return false;
            }
        }

        if (scopeMatch) {
            const scope = scopeMatch[1];
            if (!this.validScopes.includes(scope)) {
                this.warnings.push(`Uncommon scope '${scope}'. Consider: ${this.validScopes.slice(0, 5).join(', ')}, ...`);
            }
        }

        // Check imperative mood (should not end with past tense indicators)
        const pastTensePattern = /(ed|ing)$/;
        const description = subject.split(': ')[1];
        if (description && pastTensePattern.test(description.split(' ')[0])) {
            this.warnings.push('Use imperative mood: "add feature" not "added feature"');
        }

        // Should not end with period
        if (subject.endsWith('.')) {
            this.warnings.push('Subject line should not end with period');
        }

        // Should start with lowercase after colon
        const descriptionPart = subject.split(': ')[1];
        if (descriptionPart && /^[A-Z]/.test(descriptionPart)) {
            this.warnings.push('Description should start with lowercase letter');
        }

        return true;
    }

    /**
     * Validate multi-line message structure
     * @param {string[]} lines - All lines of commit message
     */
    validateMessageStructure(lines) {
        // Second line should be blank
        if (lines.length > 1 && lines[1].trim() !== '') {
            this.warnings.push('Second line should be blank to separate subject from body');
        }

        // Check line length for body (≤ 72 characters)
        for (let i = 2; i < lines.length; i++) {
            if (lines[i].length > 72) {
                this.warnings.push(`Line ${i + 1} too long: ${lines[i].length} chars (max 72)`);
            }
        }

        // Look for structure indicators
        const body = lines.slice(2).join('\n');
        const hasIntent = body.includes('Intent:') || body.match(/why|because|to|for/i);
        const hasChanges = body.includes('Changes:') || body.includes('- ') || body.includes('* ');
        const hasValue = body.includes('Value:') || body.includes('Benefits:') || body.match(/improve|enhance|enable|provide/i);

        if (lines.length > 5) { // Only suggest structure for longer commits
            if (!hasIntent && !hasChanges && !hasValue) {
                this.warnings.push('Consider adding intent, changes, or value sections for complex commits');
            }
        }
    }

    /**
     * Check for common anti-patterns
     * @param {string} message - Full commit message
     */
    checkAntiPatterns(message) {
        const antiPatterns = [
            { pattern: /^(wip|work in progress)/i, message: 'Avoid WIP commits in main branch' },
            { pattern: /^(fix|fixed) bug/i, message: 'Be more specific than "fix bug"' },
            { pattern: /^(update|updated)/i, message: 'Be more specific than "update"' },
            { pattern: /^(change|changed)/i, message: 'Be more specific than "change"' },
            { pattern: /^(add|added) stuff/i, message: 'Be more specific than "add stuff"' },
            { pattern: /oops|whoops|my bad/i, message: 'Avoid casual language in commit messages' },
            { pattern: /\bfuck|shit|damn\b/i, message: 'Keep commit messages professional' },
        ];

        antiPatterns.forEach(({ pattern, message }) => {
            if (pattern.test(message)) {
                this.warnings.push(message);
            }
        });

        // Check for merge commit (usually auto-generated)
        if (message.startsWith('Merge ')) {
            // This is usually fine, just note it
            return;
        }

        // Check for fixup/squash commits
        if (message.startsWith('fixup!') || message.startsWith('squash!')) {
            // These are fine for interactive rebase
            return;
        }
    }

    /**
     * Generate validation report
     * @returns {string} - Formatted report
     */
    generateReport() {
        let report = '';

        if (this.errors.length === 0 && this.warnings.length === 0) {
            report += '✅ Commit message follows conventional commit standards!\n';
            return report;
        }

        if (this.errors.length > 0) {
            report += '❌ COMMIT MESSAGE ERRORS:\n';
            this.errors.forEach(error => {
                report += `   • ${error}\n`;
            });
            report += '\n';
        }

        if (this.warnings.length > 0) {
            report += '⚠️  COMMIT MESSAGE SUGGESTIONS:\n';
            this.warnings.forEach(warning => {
                report += `   • ${warning}\n`;
            });
            report += '\n';
        }

        // Add helpful examples
        if (this.errors.length > 0) {
            report += '📝 GOOD EXAMPLES:\n';
            report += '   feat(tracking): add keyboard event capture\n';
            report += '   fix(security): resolve input validation vulnerability\n';
            report += '   docs(readme): update installation instructions\n';
            report += '   refactor(core): simplify event processing logic\n';
            report += '\n';

            report += '📋 VALID TYPES: ' + this.validTypes.join(', ') + '\n';
            report += '📋 COMMON SCOPES: ' + this.validScopes.slice(0, 8).join(', ') + '\n';
        }

        return report;
    }

    /**
     * Validate commit message from file or string
     * @param {string} input - File path or commit message string
     * @returns {boolean} - True if valid
     */
    validateFromInput(input) {
        let message;

        // Check if input is a file path
        if (fs.existsSync(input)) {
            try {
                message = fs.readFileSync(input, 'utf8').trim();
            } catch (error) {
                this.errors.push(`Error reading commit message file: ${error.message}`);
                return false;
            }
        } else {
            message = input;
        }

        return this.validateCommitMessage(message);
    }
}

// CLI usage
if (require.main === module) {
    const validator = new CommitMessageValidator();
    const input = process.argv[2];

    if (!input) {
        console.error('❌ Usage: node commit-msg-check.js <commit-msg-file|message>');
        process.exit(1);
    }

    console.log('🔍 Validating commit message...\n');

    const isValid = validator.validateFromInput(input);
    const report = validator.generateReport();

    console.log(report);

    if (isValid) {
        console.log('🚀 Commit message approved!');
        process.exit(0);
    } else {
        console.log('🛑 Commit message needs improvement before proceeding.');
        console.log('\n💡 TIP: Follow conventional commits: type(scope): description');
        process.exit(1);
    }
}

module.exports = CommitMessageValidator;
