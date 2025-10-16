#!/usr/bin/env node

/**
 * Security check script for Keyboard Tracker
 * Performs basic security validations before starting the app
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

class SecurityChecker {
    constructor() {
        this.errors = [];
        this.warnings = [];
    }

    /**
     * Run all security checks
     */
    async runChecks() {
        console.log('🔒 Running security checks...\n');

        await this.checkFilePermissions();
        await this.checkDependencyIntegrity();
        await this.checkConfigurationFiles();
        await this.checkElectronSecurity();

        this.reportResults();

        // Exit with error code if critical issues found
        if (this.errors.length > 0) {
            process.exit(1);
        }
    }

    /**
     * Check file permissions for sensitive files
     */
    async checkFilePermissions() {
        console.log('📁 Checking file permissions...');

        const sensitiveFiles = [
            'src/main.js',
            'src/preload.js',
            'src/database-json.js',
            'package.json'
        ];

        for (const file of sensitiveFiles) {
            try {
                const stats = fs.statSync(file);
                const permissions = stats.mode & parseInt('777', 8);

                // Check if file is writable by others
                if (permissions & parseInt('002', 8)) {
                    this.errors.push(`⚠️ ${file} is writable by others (permissions: ${permissions.toString(8)})`);
                } else if (permissions & parseInt('022', 8)) {
                    this.warnings.push(`⚠️ ${file} is writable by group (permissions: ${permissions.toString(8)})`);
                }
            } catch (error) {
                this.errors.push(`❌ Cannot check permissions for ${file}: ${error.message}`);
            }
        }
    }

    /**
     * Check dependency integrity
     */
    async checkDependencyIntegrity() {
        console.log('📦 Checking dependency integrity...');

        try {
            // Check if package-lock.json exists (for integrity)
            if (!fs.existsSync('package-lock.json')) {
                this.warnings.push('📦 package-lock.json not found - dependency integrity cannot be verified');
                return;
            }

            // Check for known vulnerable patterns in dependencies
            const packageLock = JSON.parse(fs.readFileSync('package-lock.json', 'utf8'));
            const vulnerablePackages = [
                'electron@1.', 'electron@2.', 'electron@3.', 'electron@4.', 'electron@5.',
                'lodash@4.17.20', 'handlebars@4.1.2', 'minimist@1.2.0'
            ];

            // Recursively check all dependencies
            this.checkDependencyTree(packageLock.packages || {}, vulnerablePackages);

        } catch (error) {
            this.errors.push(`❌ Error checking dependencies: ${error.message}`);
        }
    }

    /**
     * Recursively check dependency tree for vulnerabilities
     * @param {Object} packages - Package tree
     * @param {Array} vulnerablePackages - List of vulnerable package patterns
     */
    checkDependencyTree(packages, vulnerablePackages) {
        for (const [packagePath, packageInfo] of Object.entries(packages)) {
            if (!packageInfo.version) continue;

            const packageName = packagePath.split('node_modules/').pop();
            const fullName = `${packageName}@${packageInfo.version}`;

            for (const vulnerable of vulnerablePackages) {
                if (fullName.startsWith(vulnerable)) {
                    this.errors.push(`🚨 Vulnerable dependency detected: ${fullName}`);
                }
            }
        }
    }

    /**
     * Check configuration files for security issues
     */
    async checkConfigurationFiles() {
        console.log('⚙️ Checking configuration files...');

        // Check main.js for security settings
        try {
            const mainContent = fs.readFileSync('src/main.js', 'utf8');

            if (!mainContent.includes('nodeIntegration: false')) {
                this.errors.push('🚨 nodeIntegration should be disabled in main.js');
            }

            if (!mainContent.includes('contextIsolation: true')) {
                this.errors.push('🚨 contextIsolation should be enabled in main.js');
            }

            if (mainContent.includes('webSecurity: false')) {
                this.errors.push('🚨 webSecurity should not be disabled in main.js');
            }

        } catch (error) {
            this.errors.push(`❌ Cannot read main.js: ${error.message}`);
        }

        // Check index.html for CSP
        try {
            const htmlContent = fs.readFileSync('assets/index.html', 'utf8');

            if (!htmlContent.includes('Content-Security-Policy')) {
                this.warnings.push('⚠️ Content Security Policy not found in index.html');
            }

        } catch (error) {
            this.warnings.push(`⚠️ Cannot read index.html: ${error.message}`);
        }
    }

    /**
     * Check Electron-specific security configurations
     */
    async checkElectronSecurity() {
        console.log('⚡ Checking Electron security configuration...');

        try {
            const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
            const electronVersion = packageJson.devDependencies?.electron || packageJson.dependencies?.electron;

            if (!electronVersion) {
                this.errors.push('❌ Electron not found in dependencies');
                return;
            }

            // Check for minimum Electron version (security updates)
            const versionMatch = electronVersion.match(/(\d+)\./);
            const majorVersion = versionMatch ? parseInt(versionMatch[1]) : 0;

            if (majorVersion < 20) {
                this.errors.push(`🚨 Electron version ${electronVersion} is outdated and may have security vulnerabilities`);
            } else if (majorVersion < 30) {
                this.warnings.push(`⚠️ Electron version ${electronVersion} should be updated to latest for security`);
            }

        } catch (error) {
            this.errors.push(`❌ Error checking Electron version: ${error.message}`);
        }
    }

    /**
     * Report security check results
     */
    reportResults() {
        console.log('\n📊 Security Check Results:');
        console.log('='.repeat(50));

        if (this.errors.length === 0 && this.warnings.length === 0) {
            console.log('✅ All security checks passed!');
            return;
        }

        if (this.errors.length > 0) {
            console.log('\n🚨 CRITICAL ISSUES (must fix):');
            this.errors.forEach(error => console.log(`  ${error}`));
        }

        if (this.warnings.length > 0) {
            console.log('\n⚠️ WARNINGS (recommended to fix):');
            this.warnings.forEach(warning => console.log(`  ${warning}`));
        }

        console.log('\n📋 Summary:');
        console.log(`  Critical issues: ${this.errors.length}`);
        console.log(`  Warnings: ${this.warnings.length}`);

        if (this.errors.length > 0) {
            console.log('\n❌ Security check failed. Please fix critical issues before running the app.');
        } else {
            console.log('\n✅ Security check passed with warnings.');
        }
    }
}

// Run security checks if script is executed directly
if (require.main === module) {
    const checker = new SecurityChecker();
    checker.runChecks().catch(error => {
        console.error('❌ Security check failed:', error);
        process.exit(1);
    });
}

module.exports = SecurityChecker;
