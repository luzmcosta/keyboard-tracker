# Commit Message Standards

This project enforces automated commit message validation using conventional commit standards to ensure consistent, searchable, and meaningful commit history.

## 🎯 **Automated Validation**

Every commit message is automatically validated against these standards:

### ✅ **What Gets Checked:**
- **Format**: `type(scope): description` structure
- **Length**: Subject line ≤ 50 characters, body lines ≤ 72 characters
- **Types**: Must use valid conventional commit types
- **Scopes**: Project-specific scope validation
- **Mood**: Imperative mood ("add" not "added")
- **Style**: Lowercase after colon, no trailing period

### ❌ **What Gets Blocked:**
- Invalid format (missing type, colon, description)
- Unknown commit types
- Subject lines over 50 characters
- Past tense or casual language
- Empty or inappropriate commit messages

## 📝 **Message Format**

### Basic Format
```
type(scope): brief description
```

### Extended Format (for complex changes)
```
type(scope): brief description

Intent: Why this change was needed - what problem does it solve?

Changes:
- Technical details of what was modified
- Files affected and key implementation notes
- Important architectural decisions

Value: Benefits this provides to users, developers, or the system.
```

## 🏷️ **Valid Types**

| Type | Purpose | Example |
|------|---------|---------|
| `feat` | New feature | `feat(tracking): add key combination detection` |
| `fix` | Bug fix | `fix(security): resolve input validation bypass` |
| `refactor` | Code improvement | `refactor(core): simplify event processing` |
| `docs` | Documentation | `docs(readme): update installation guide` |
| `security` | Security fix | `security(auth): implement input sanitization` |
| `perf` | Performance | `perf(database): optimize query caching` |
| `style` | Formatting | `style(ui): fix button alignment` |
| `test` | Testing | `test(core): add unit tests for tracker` |
| `chore` | Maintenance | `chore(deps): update electron to v38.3.0` |
| `ci` | CI/CD | `ci(hooks): add automated testing` |
| `build` | Build system | `build(webpack): optimize bundle size` |
| `revert` | Revert commit | `revert: feat(ui): remove problematic feature` |

## 🎯 **Valid Scopes**

| Scope | Purpose | Example |
|-------|---------|---------|
| `core` | Main app logic | `feat(core): add event processing` |
| `ui` | User interface | `fix(ui): resolve layout overflow` |
| `tracking` | Keyboard monitoring | `feat(tracking): add macOS support` |
| `analytics` | Data analysis | `feat(analytics): add usage charts` |
| `security` | Security features | `security(core): add input validation` |
| `database` | Data storage | `fix(database): resolve saving issue` |
| `config` | Configuration | `chore(config): update default settings` |
| `docs` | Documentation | `docs(api): add JSDoc comments` |
| `scripts` | Build scripts | `chore(scripts): add pre-commit hook` |
| `hooks` | Git automation | `feat(hooks): add commit validation` |

## ✅ **Good Examples**

### Simple Changes
```bash
fix(tracking): resolve key event duplication
docs(readme): update macOS permission steps
style(ui): align dashboard button spacing
perf(core): optimize event listener cleanup
security(input): sanitize user configuration
```

### Complex Changes
```bash
feat(analytics): add keyboard usage heatmap

Intent: Users requested visual representation of key usage patterns
to identify ergonomic issues and optimize their keyboard layouts.

Changes:
- Add `HeatmapRenderer` class in `src/analytics/heatmap.js`
- Implement color-coded frequency mapping algorithm
- Create heatmap visualization tab in main UI
- Add CSS gradients for heat intensity display
- Update database schema to store positional data

Value: Provides intuitive visual feedback helping users identify
repetitive strain patterns and optimize typing efficiency.
```

## ❌ **Anti-Patterns**

```bash
# Too vague
❌ "fix bug"
❌ "update files"
❌ "changed stuff"

# Wrong format
❌ "Add new feature for keyboard tracking"
❌ "Fixed: the security vulnerability"
❌ "tracking: Added key combination support"

# Wrong mood
❌ "feat(ui): added dashboard button"
❌ "fix(core): fixed memory leak issue"
❌ "docs(readme): updated installation steps"

# Too long
❌ "feat(tracking): implement comprehensive keyboard event monitoring system"
```

## 🛠️ **Tools & Testing**

### Manual Validation
```bash
# Test a commit message
npm run commit-msg "feat(ui): add settings panel"

# Run pre-commit checks (includes message validation)
npm run pre-commit
```

### Git Integration
```bash
# Commit with validation (automatic)
git commit -m "feat(core): add event processing"

# If message fails validation, you'll see:
❌ Commit message validation failed. Commit aborted.
💡 Please fix the issues above and try again.
```

### Format Reference
```bash
# View detailed guidelines
cat .github/commit.prompt

# Check validation script
node scripts/commit-msg-check.js "your message here"
```

## 📊 **Validation Report Example**

```
🔍 Validating commit message...

❌ COMMIT MESSAGE ERRORS:
   • Subject line too long: 52 chars (max 50)
   • Invalid commit type 'added'. Valid types: feat, fix, refactor...

⚠️  COMMIT MESSAGE SUGGESTIONS:
   • Use imperative mood: "add feature" not "added feature"
   • Consider using scope: feat(tracking): ...

📝 GOOD EXAMPLES:
   feat(tracking): add keyboard event capture
   fix(security): resolve input validation vulnerability
   docs(readme): update installation instructions

🛑 Commit message needs improvement before proceeding.
```

## 🎯 **Benefits**

✅ **Consistent History**: All commits follow the same readable format
✅ **Searchable**: Easy to find specific types of changes
✅ **Automated Changelog**: Tools can generate changelogs from commit types
✅ **Clear Intent**: Each commit explains what and why
✅ **Professional Standards**: Industry-standard conventional commits
✅ **Team Alignment**: Same standards for all contributors

---

*This automated validation ensures every commit contributes to a clean, professional, and maintainable project history.*
