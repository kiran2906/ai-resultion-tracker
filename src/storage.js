// Mock storage API for local development
const storage = {
  async get(key) {
    try {
      const value = localStorage.getItem(key);
      return value ? { key, value, shared: false } : null;
    } catch (error) {
      throw new Error(`Failed to get ${key}`);
    }
  },

  async set(key, value) {
    try {
      localStorage.setItem(key, value);
      return { key, value, shared: false };
    } catch (error) {
      throw new Error(`Failed to set ${key}`);
    }
  },

  async delete(key) {
    try {
      localStorage.removeItem(key);
      return { key, deleted: true, shared: false };
    } catch (error) {
      throw new Error(`Failed to delete ${key}`);
    }
  },

  async list(prefix = '') {
    try {
      const keys = Object.keys(localStorage).filter(k => k.startsWith(prefix));
      return { keys, prefix, shared: false };
    } catch (error) {
      throw new Error('Failed to list keys');
    }
  }
};

// Make it available globally
if (typeof window !== 'undefined') {
  window.storage = storage;
}

export default storage;