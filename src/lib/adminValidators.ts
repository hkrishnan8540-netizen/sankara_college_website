import type {
  EmailFieldValidation,
  NumberFieldSingleValidation,
  TextFieldSingleValidation,
  TextareaFieldValidation,
} from 'payload'

/**
 * Required non-empty plain text validator with configurable length bounds.
 */
export function validateRequiredText(
  label = 'This field',
  minLen = 1,
  maxLen = 300,
): TextFieldSingleValidation {
  return (val) => {
    const str = typeof val === 'string' ? val.trim() : ''
    if (!str) return `${label} is required and cannot be blank.`
    if (str.length < minLen) return `${label} must be at least ${minLen} character${minLen === 1 ? '' : 's'}.`
    if (str.length > maxLen) return `${label} must be ${maxLen} characters or fewer.`
    return true
  }
}

/**
 * Optional text validator enforcing trimmed max length when provided.
 */
export function validateOptionalText(label = 'This field', maxLen = 500): TextFieldSingleValidation {
  return (val) => {
    if (val === undefined || val === null || val === '') return true
    if (typeof val !== 'string') return `${label} must be text.`
    if (val.trim().length > maxLen) return `${label} must be ${maxLen} characters or fewer.`
    return true
  }
}

/**
 * Optional textarea validator enforcing trimmed max length when provided.
 */
export function validateTextareaField(
  label = 'This field',
  opts: { required?: boolean; maxLen?: number } = {},
): TextareaFieldValidation {
  const { required = false, maxLen = 50000 } = opts
  return (val) => {
    const str = typeof val === 'string' ? val.trim() : ''
    if (!str) {
      return required ? `${label} is required and cannot be blank.` : true
    }
    if (str.length > maxLen) return `${label} must be ${maxLen} characters or fewer.`
    return true
  }
}

/**
 * URL slug validator (alphanumeric segments separated by hyphens; supports Unicode slugs for Tamil news).
 */
export function validateSlug(
  label = 'Slug',
  opts: boolean | { required?: boolean; allowUnicode?: boolean } = true,
): TextFieldSingleValidation {
  const required = typeof opts === 'boolean' ? opts : opts.required ?? true
  const allowUnicode = typeof opts === 'boolean' ? false : Boolean(opts.allowUnicode)
  return (val) => {
    const str = typeof val === 'string' ? val.trim() : ''
    if (!str) return required ? `${label} is required.` : true
    if (/^https?:\/\//i.test(str) || str.startsWith('/')) {
      return `${label} must be a short slug, not a full URL or path.`
    }
    if (/\s/.test(str)) {
      return `${label} cannot contain spaces; use hyphens instead.`
    }
    if (allowUnicode) {
      if (/[\/\\?#&=<>"'`]/.test(str) || str.startsWith('-')) {
        return `${label} contains invalid URL characters or starts with a hyphen.`
      }
    } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(str)) {
      return `${label} can only contain letters, numbers, and hyphens (e.g. computer-science).`
    }
    if (str.length > 200) return `${label} must be 200 characters or fewer.`
    return true
  }
}

/**
 * Nested site route path validator (e.g. departments/computer-science or test-page).
 */
export function validateSitePath(label = 'Page Path', required = true): TextFieldSingleValidation {
  return (val) => {
    const str = typeof val === 'string' ? val.trim() : ''
    if (!str) return required ? `${label} is required.` : true
    if (/^https?:\/\//i.test(str)) return `${label} must be a relative path (no http:// or domain).`
    const cleaned = str.replace(/^\/+|\/+$/g, '')
    if (!cleaned) return `${label} cannot be just slashes.`
    if (/\s/.test(cleaned)) return `${label} cannot contain spaces; use hyphens instead.`
    if (!/^[a-z0-9]+(?:[-_][a-z0-9]+)*(?:\/[a-z0-9]+(?:[-_][a-z0-9]+)*)*$/i.test(cleaned)) {
      return `${label} must contain valid path segments like departments/computer-science.`
    }
    const first = cleaned.split('/')[0]?.toLowerCase()
    if (['admin', 'api', '_next', 'portal-api', 'view-document'].includes(first)) {
      return `"${first}" is a reserved system route prefix.`
    }
    return true
  }
}

/**
 * Navigational link / CTA URL validator. Rejects unsafe schemes and malformed spaces.
 */
export function validateLinkHref(
  label = 'Link URL',
  opts: { required?: boolean; allowHash?: boolean; allowMailTel?: boolean } = {},
): TextFieldSingleValidation {
  const { required = false, allowHash = true, allowMailTel = true } = opts
  return (val) => {
    const str = typeof val === 'string' ? val.trim() : ''
    if (!str) return required ? `${label} is required.` : true
    if (/^(javascript|data|vbscript):/i.test(str)) {
      return `${label} contains an unsafe URL scheme.`
    }
    if (str === '#') return allowHash ? true : `${label} cannot be "#".`
    if (allowHash && (str === '#' || /^#[a-z0-9_-]+$/i.test(str))) return true
    if (allowMailTel && (/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(str) || /^tel:[0-9+\-\s()]{5,}$/i.test(str))) {
      return true
    }
    if (str.startsWith('/') && !str.startsWith('//')) {
      if (/\s/.test(str)) return `${label} path cannot contain raw spaces.`
      return true
    }
    if (/^https?:\/\//i.test(str)) {
      if (/\s/.test(str)) return `${label} URL cannot contain raw spaces.`
      try {
        const parsed = new URL(str)
        if (!parsed.hostname || !parsed.hostname.includes('.')) {
          return `${label} must include a valid domain name.`
        }
        return true
      } catch {
        return `Enter a valid ${label} (e.g. /about-us or https://example.com).`
      }
    }
    return `${label} must start with /, http://, https://${allowHash ? ', or #' : ''}.`
  }
}

/**
 * Document/PDF URL validator. Ensures files point locally (/wp-uploads/... or /api/media/file/...)
 * or valid external document URLs while blocking reference sankaracollege.edu.in hotlinks.
 */
export function validateDocumentUrl(
  label = 'Document URL',
  required = false,
): TextFieldSingleValidation {
  return (val) => {
    const str = typeof val === 'string' ? val.trim() : ''
    if (!str) return required ? `${label} is required.` : true
    if (/^(javascript|data|vbscript):/i.test(str)) {
      return `${label} contains an unsafe URL scheme.`
    }
    if (str === '#') return required ? `${label} cannot be "#".` : true
    if (/^https?:\/\/(?:www\.)?sankaracollege\.edu\.in\/wp-content\/uploads\//i.test(str)) {
      return 'Do not link directly to the reference website. Upload the document or use a local /wp-uploads/... path.'
    }
    if (str.startsWith('/') && !str.startsWith('//')) {
      if (/\s/.test(str)) {
        return `${label} path contains spaces; replace spaces with %20 or upload the file.`
      }
      return true
    }
    if (/^https?:\/\//i.test(str)) {
      if (/\s/.test(str)) return `${label} URL cannot contain raw spaces.`
      try {
        new URL(str)
        return true
      } catch {
        return `Enter a valid ${label} starting with /wp-uploads/... or https://.`
      }
    }
    return `${label} must start with /wp-uploads/, /api/media/file/, /, or https://.`
  }
}

/**
 * Hex color validator (#RRGGBB).
 */
export function validateHexColor(label = 'Color'): TextFieldSingleValidation {
  return (val) => {
    const str = typeof val === 'string' ? val.trim() : ''
    if (!str) return `${label} hex code is required (e.g. #5F0030).`
    if (!/^#[0-9a-fA-F]{6}$/.test(str)) {
      return `${label} must be a 6-digit hex code like #5F0030.`
    }
    return true
  }
}

/**
 * Core email validation logic shared across text and email field types.
 */
function checkEmailString(val: unknown, label: string, required: boolean): string | true {
  const str = typeof val === 'string' ? val.trim() : ''
  if (!str) return required ? `${label} is required.` : true
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(str)) {
    return `Enter a valid ${label.toLowerCase()} (e.g. admin@sankaracollege.edu.in).`
  }
  return true
}

/**
 * Email address validator for text fields.
 */
export function validateEmail(label = 'Email Address', required = false): TextFieldSingleValidation {
  return (val) => checkEmailString(val, label, required)
}

/**
 * Email address validator for Payload `type: 'email'` fields.
 */
export function validateEmailField(label = 'Email Address', required = false): EmailFieldValidation {
  return (val) => checkEmailString(val, label, required)
}

/**
 * Phone/landline number validator supporting Indian landlines (044-27264066) and mobile numbers.
 */
export function validatePhone(label = 'Phone Number', required = false): TextFieldSingleValidation {
  return (val) => {
    const str = typeof val === 'string' ? val.trim() : ''
    if (!str) return required ? `${label} is required.` : true
    if (!/^[0-9+\-\s()/,.]{6,40}$/.test(str)) {
      return `${label} can only contain numbers, spaces, +, -, and parentheses.`
    }
    const digitCount = str.replace(/\D/g, '').length
    if (digitCount < 6 || digitCount > 24) {
      return `${label} must contain between 6 and 24 digits.`
    }
    return true
  }
}

/**
 * Integer range validator for counts and display orders.
 */
export function validateIntegerRange(
  label = 'Number',
  min = 0,
  max = 10000,
): NumberFieldSingleValidation {
  return (val) => {
    if (val === undefined || val === null) return true
    if (typeof val !== 'number' || Number.isNaN(val) || !Number.isFinite(val)) {
      return `${label} must be a valid number.`
    }
    if (!Number.isInteger(val)) return `${label} must be a whole number.`
    if (val < min || val > max) return `${label} must be between ${min} and ${max}.`
    return true
  }
}

/**
 * Bank IFSC validator (11-character Indian Financial System Code).
 */
export function validateIfsc(label = 'IFSC Code'): TextFieldSingleValidation {
  return (val) => {
    const str = typeof val === 'string' ? val.trim() : ''
    if (!str) return true
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/i.test(str)) {
      return `${label} must be 11 characters in standard IFSC format (e.g. IDIB000S145).`
    }
    return true
  }
}

/**
 * Bank account number validator (digits only, 6-22 digits).
 */
export function validateBankAccount(label = 'Account Number'): TextFieldSingleValidation {
  return (val) => {
    const str = typeof val === 'string' ? val.trim() : ''
    if (!str) return true
    if (!/^[0-9\s-]{6,25}$/.test(str)) {
      return `${label} must contain 6 to 25 digits.`
    }
    const digits = str.replace(/\D/g, '')
    if (digits.length < 6 || digits.length > 22) {
      return `${label} must have 6 to 22 numeric digits.`
    }
    return true
  }
}

/**
 * Short display badge validator (e.g. 01, 02).
 */
export function validateBadgeCode(label = 'Badge Number'): TextFieldSingleValidation {
  return (val) => {
    const str = typeof val === 'string' ? val.trim() : ''
    if (!str) return true
    if (!/^[a-z0-9]{1,6}$/i.test(str)) {
      return `${label} must be 1 to 6 letters/digits (e.g. 01).`
    }
    return true
  }
}

/**
 * Day of month validator (1 to 31 or 01 to 31).
 */
export function validateNewsDay(label = 'Day'): TextFieldSingleValidation {
  return (val) => {
    const str = typeof val === 'string' ? val.trim() : ''
    if (!str) return true
    if (!/^\d{1,2}$/.test(str)) return `${label} must be a 1 or 2 digit day (01–31).`
    const n = Number.parseInt(str, 10)
    if (n < 1 || n > 31) return `${label} must be between 1 and 31.`
    return true
  }
}

/**
 * Month label validator (e.g. Jan, Jun, December).
 */
export function validateNewsMonth(label = 'Month'): TextFieldSingleValidation {
  return (val) => {
    const str = typeof val === 'string' ? val.trim() : ''
    if (!str) return true
    if (!/^[A-Za-z.]{2,12}$/.test(str)) {
      return `${label} must be a month name or abbreviation (e.g. Jun).`
    }
    return true
  }
}

/**
 * Custom CSS validator blocking HTML script injection and unbalanced braces.
 */
export function validateCustomCss(): TextareaFieldValidation {
  return (val) => {
    const str = typeof val === 'string' ? val.trim() : ''
    if (!str) return true
    if (/<\s*\/?\s*(?:script|style|iframe|object)/i.test(str)) {
      return 'Custom CSS cannot contain HTML or script tags.'
    }
    let balance = 0
    for (const ch of str) {
      if (ch === '{') balance++
      else if (ch === '}') {
        balance--
        if (balance < 0) return 'Custom CSS has an unexpected closing "}" brace.'
      }
    }
    if (balance !== 0) return 'Custom CSS has unclosed "{" braces.'
    return true
  }
}
