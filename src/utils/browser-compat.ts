// Define the browser type for Firefox
declare namespace browser {
  const runtime: typeof chrome.runtime;
  const storage: typeof chrome.storage;
}

export const browserAPI = {
  runtime: {
    sendMessage: (message: any): Promise<any> => {
      return new Promise((resolve, reject) => {
        try {
          if (typeof chrome !== 'undefined') {
            chrome.runtime.sendMessage(message, (response) => {
              if (chrome.runtime.lastError) {
                reject(chrome.runtime.lastError);
              } else {
                resolve(response);
              }
            });
          } else if (typeof browser !== 'undefined') {
            // Firefox
            browser.runtime.sendMessage(message).then(resolve).catch(reject);
          } else {
            reject(new Error('No browser runtime API available'));
          }
        } catch (e) {
          reject(e);
        }
      });
    }
  },
  
  storage: {
    local: {
      get: (keys: string | string[] | object): Promise<any> => {
        return new Promise((resolve, reject) => {
          try {
            if (typeof chrome !== 'undefined') {
              chrome.storage.local.get(keys, (result) => {
                if (chrome.runtime.lastError) {
                  reject(chrome.runtime.lastError);
                } else {
                  resolve(result);
                }
              });
            } else if (typeof browser !== 'undefined') {
              browser.storage.local.get(keys).then(resolve).catch(reject);
            } else {
              reject(new Error('No browser storage API available'));
            }
          } catch (e) {
            reject(e);
          }
        });
      },
      
      set: (items: object): Promise<void> => {
        return new Promise((resolve, reject) => {
          try {
            if (typeof chrome !== 'undefined') {
              chrome.storage.local.set(items, () => {
                if (chrome.runtime.lastError) {
                  reject(chrome.runtime.lastError);
                } else {
                  resolve();
                }
              });
            } else if (typeof browser !== 'undefined') {
              browser.storage.local.set(items).then(resolve).catch(reject);
            } else {
              reject(new Error('No browser storage API available'));
            }
          } catch (e) {
            reject(e);
          }
        });
      }
    }
  }
}; 