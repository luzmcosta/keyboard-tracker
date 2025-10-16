# Security Documentation

This document provides comprehensive security information for the Keyboard Tracker application.

## 🔒 Security Architecture Overview

The Keyboard Tracker implements **defense-in-depth security** with multiple layers of protection:

### 1. **Process Isolation** ✅
- **Context Isolation**: Enabled (`contextIsolation: true`)
- **Node Integration**: Disabled (`nodeIntegration: false`)
- **Secure IPC**: All communication through controlled preload bridge
- **Separate Processes**: Main and renderer processes completely isolated

### 2. **Input Validation & Sanitization** ✅
- **Enhanced Input Validation**: Comprehensive validation system for all user inputs
- **Size Limits**: 1MB max for configuration data, 100 chars for names
- **Pattern Validation**: Regex-based validation for safe characters only
- **Structure Validation**: JSON structure and nesting depth checks
- **Dangerous Property Detection**: Blocks `__proto__`, `constructor`, `prototype`
- **Sanitization**: Recursive cleaning of dangerous keys and properties

### 3. **File System Security** ✅
- **Secure Permissions**: Database directory created with 700 (owner-only)
- **File Permissions**: All data files saved with 600 (owner read/write only)
- **Permission Verification**: Automatic checking and fixing of overly permissive permissions
- **Path Validation**: All file operations use validated, absolute paths

### 4. **Error Handling & Information Disclosure** ✅
- **Error Sanitization**: All error messages filtered to prevent sensitive data leakage
- **Path Obfuscation**: File paths replaced with generic placeholders
- **Stack Trace Filtering**: Only first line of errors shown to users
- **Length Limiting**: Error messages truncated to prevent buffer issues
- **HTML Stripping**: All HTML/XML tags removed from error messages

### 5. **Content Security** ✅
- **Content Security Policy**: Comprehensive CSP headers implemented
- **DOM Security**: Safe element creation using `createElement()` + `textContent`
- **No Inline Handlers**: All event handlers use `addEventListener()`
- **XSS Prevention**: Multiple layers of XSS protection

### 6. **Dependency Security** ✅
- **Automated Auditing**: Pre-start security checks for all dependencies
- **Vulnerability Scanning**: Integration with `npm audit` for known CVEs
- **Version Checking**: Minimum version requirements for security-critical packages
- **Regular Updates**: Automated scripts for dependency updates

## 🛡️ Security Features Implementation

### Input Validation Functions

#### `validateKeymapInput(name, data)`
**Purpose**: Validates keymap configuration inputs before processing
**Security Checks**:
- Name length validation (max 100 chars)
- Character pattern validation (alphanumeric + safe symbols only)
- Data size validation (max 1MB)
- JSON structure validation
- Dangerous property detection
- Nesting depth limits (max 10 levels)

**Returns**: `{isValid: boolean, error?: string}`

#### `sanitizeKeymapData(data)`
**Purpose**: Recursively sanitizes configuration data objects
**Security Actions**:
- Deep clones data to prevent mutation
- Removes dangerous properties (`__proto__`, `constructor`, `prototype`)
- Validates object structure
- Prevents prototype pollution

#### `sanitizeErrorMessage(message)`
**Purpose**: Sanitizes error messages to prevent information disclosure
**Security Actions**:
- Removes sensitive file paths
- Strips HTML/XML tags
- Limits message length
- Maps technical errors to user-friendly messages

### File System Security

#### Directory Permissions
```javascript
// Creates directories with owner-only access
await fs.mkdir(this.dataDir, { recursive: true, mode: 0o700 });
```

#### File Security
```javascript
// Saves files with owner read/write only
await fs.writeFile(filePath, data, { mode: 0o600 });
```

#### Permission Verification
- Automatic checking of file/directory permissions
- Warning messages for overly permissive permissions
- Automatic fixing of insecure permissions where possible

### Content Security Policy

```html
<meta http-equiv="Content-Security-Policy"
      content="default-src 'self';
               script-src 'self';
               style-src 'self' 'unsafe-inline';
               img-src 'self' data:;
               font-src 'self';
               object-src 'none';
               base-uri 'self';">
```

**Policy Details**:
- `default-src 'self'`: Only load resources from same origin
- `script-src 'self'`: Only execute scripts from same origin
- `style-src 'self' 'unsafe-inline'`: Styles from same origin + inline (needed for dynamic styling)
- `object-src 'none'`: No object/embed/applet elements
- `base-uri 'self'`: Base URLs must be same origin

## 🔧 Security Tools & Scripts

### Automated Security Checks

#### `npm run security-check`
Runs comprehensive security validation:
- File permission checking
- Dependency vulnerability scanning
- Configuration validation
- Electron security settings verification

#### `npm run security-audit`
Runs dependency security audit:
```bash
npm audit --audit-level=moderate
```

#### `npm run security-fix`
Automatically fixes known vulnerabilities:
```bash
npm audit fix
```

### Security Validation Workflow

1. **Pre-start Validation**: Runs automatically before `npm start`
2. **File Permission Check**: Validates sensitive file permissions
3. **Dependency Scan**: Checks for known vulnerable packages
4. **Configuration Check**: Verifies Electron security settings
5. **Error Reporting**: Clear reporting of issues and fixes

## 🚨 Security Incident Response

### If Security Issues Are Detected

1. **Critical Issues**: App will not start if critical security problems are found
2. **Warnings**: App will start but display security warnings
3. **Auto-fixing**: Many issues are automatically resolved where possible
4. **Manual Review**: Some issues require manual intervention

### Security Logs

Security events are logged with appropriate detail:
- Permission fixes: `"Fixed directory permissions to owner-only access"`
- Validation failures: Detailed error messages with remediation steps
- Dependency issues: Clear identification of vulnerable packages

## 📋 Security Checklist

### Development Security Checklist
- [ ] All user inputs validated and sanitized
- [ ] Error messages don't leak sensitive information
- [ ] File permissions are restrictive (600/700)
- [ ] Dependencies are up-to-date and vulnerability-free
- [ ] Electron security best practices followed
- [ ] Content Security Policy implemented
- [ ] No inline event handlers or `eval()` usage
- [ ] IPC communication properly sandboxed

### Deployment Security Checklist
- [ ] Security checks pass (`npm run security-check`)
- [ ] No high/critical vulnerability findings
- [ ] File permissions verified
- [ ] CSP headers working correctly
- [ ] Error handling tested
- [ ] Input validation tested with malicious inputs

## 🔍 Security Testing

### Manual Security Testing

1. **Input Validation Testing**:
   - Test with oversized inputs (>1MB)
   - Test with malicious JSON (`{"__proto__": {"isAdmin": true}}`)
   - Test with HTML/XSS payloads
   - Test with special characters and unicode

2. **File Permission Testing**:
   - Verify database files have 600 permissions
   - Verify database directory has 700 permissions
   - Test permission fixing functionality

3. **Error Handling Testing**:
   - Trigger various error conditions
   - Verify sensitive paths are obfuscated
   - Verify error messages are user-friendly

### Automated Security Testing

The security check script validates:
- File permissions on sensitive files
- Electron security configuration
- Dependency vulnerabilities
- Configuration file integrity

## 📚 Security References

### Electron Security Guidelines
- [Electron Security Checklist](https://www.electronjs.org/docs/tutorial/security)
- [Context Isolation](https://www.electronjs.org/docs/tutorial/context-isolation)
- [Security Best Practices](https://www.electronjs.org/docs/tutorial/security#security-recommendations)

### General Security Resources
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Node.js Security Checklist](https://blog.risingstack.com/node-js-security-checklist/)
- [Content Security Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP)

## 🔄 Security Updates

### Regular Maintenance
- **Weekly**: Run `npm audit` to check for new vulnerabilities
- **Monthly**: Update dependencies to latest secure versions
- **Quarterly**: Review and update security policies
- **Annually**: Comprehensive security architecture review

### Security Version History
- **v1.0.0**: Initial security implementation
- **v1.0.1**: Enhanced input validation and file permissions
- **v1.0.2**: Added automated security auditing and error sanitization

---

**Security Contact**: For security-related issues, please review the code and run the automated security checks. This is an open-source project - all security implementations are transparent and auditable.
