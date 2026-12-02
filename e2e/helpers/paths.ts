import path from 'node:path'

// Saved login sessions (cookies). The folder is gitignored: never commit these files.
export const AUTH_DIR = path.join(__dirname, '..', '.auth')
export const ADMIN_STATE = path.join(AUTH_DIR, 'admin.json')
export const CUSTOMER_STATE = path.join(AUTH_DIR, 'customer.json')
