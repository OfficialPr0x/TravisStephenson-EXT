import React, { useState } from 'react';
import { setPrivateIntegrationToken, storeToken } from '@/utils/storage';

interface ApiKeyModalProps {
  onSave: (token: string) => void;
  onCancel: () => void;
}

// Direct validation function that uses XMLHttpRequest to avoid CORS issues
const validateTokenDirectly = (token: string): Promise<boolean> => {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', 'https://rest.gohighlevel.com/v1/contacts');
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.setRequestHeader('Accept', 'application/json');
    
    xhr.onload = function() {
      console.log('XHR response status:', xhr.status, xhr.statusText);
      // 401 means the endpoint exists but the token is invalid
      // 200 means the token is valid
      // Either way, the endpoint is correct
      resolve(xhr.status === 200);
    };
    
    xhr.onerror = function() {
      console.error('XHR error occurred');
      resolve(false);
    };
    
    xhr.send();
  });
};

export const ApiKeyModal: React.FC<ApiKeyModalProps> = ({ onSave, onCancel }) => {
  const [token, setToken] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [step, setStep] = useState<'info' | 'token' | 'validation'>('info');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!token.trim()) {
      setError('Please enter a valid private integration token');
      return;
    }
    
    setIsValidating(true);
    setError(null);
    setSuccess(null);
    setStep('validation');
    
    try {
      console.log('[ApiKeyModal] Storing token:', token);
      await storeToken(token);
      await setPrivateIntegrationToken(token);
      console.log('[ApiKeyModal] Token stored. Validating...');
      
      // Then try to validate
      const isValid = await validateTokenDirectly(token);
      console.log('[ApiKeyModal] Token validation result:', isValid);
      
      // Even if validation fails, proceed with saving the token
      // This allows users to use the app even if there are temporary API issues
      onSave(token);
      
      if (isValid) {
        setSuccess('Token validated and saved successfully!');
      } else {
        // We're still showing success, but with a note about validation
        setSuccess('Token saved, but could not be validated with the API. The extension will still try to use it.');
      }
    } catch (err) {
      console.error('[ApiKeyModal] Token saving error:', err);
      // Still save the token even if there's an error
      onSave(token);
      setSuccess('Token saved, but there was an error during validation. The extension will still try to use it.');
    } finally {
      setIsValidating(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-blue-900/80 to-indigo-900/80 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl max-w-md w-full border border-gray-200 dark:border-gray-700 overflow-hidden">
        {/* Header with progress steps */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4 text-white">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold">GoHighLevel Attribution</h2>
            <button
              onClick={onCancel}
              className="text-white/80 hover:text-white transition-colors"
              aria-label="Close"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          
          {/* Progress indicator */}
          <div className="flex items-center mt-4">
            <div className={`flex items-center justify-center w-8 h-8 rounded-full ${step === 'info' || step === 'token' || step === 'validation' ? 'bg-white text-blue-600' : 'bg-blue-500/50 text-white'} font-bold`}>1</div>
            <div className={`flex-1 h-1 mx-2 ${step === 'token' || step === 'validation' ? 'bg-white' : 'bg-blue-500/50'}`}></div>
            <div className={`flex items-center justify-center w-8 h-8 rounded-full ${step === 'token' || step === 'validation' ? 'bg-white text-blue-600' : 'bg-blue-500/50 text-white'} font-bold`}>2</div>
            <div className={`flex-1 h-1 mx-2 ${step === 'validation' ? 'bg-white' : 'bg-blue-500/50'}`}></div>
            <div className={`flex items-center justify-center w-8 h-8 rounded-full ${step === 'validation' ? 'bg-white text-blue-600' : 'bg-blue-500/50 text-white'} font-bold`}>3</div>
          </div>
        </div>
        
        {step === 'info' && (
          <div className="p-6">
            <div className="flex items-center justify-center my-6">
              <div className="w-20 h-20 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                <svg className="w-12 h-12 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
            
            <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-4 text-center">Welcome to GHL Attribution</h3>
            
            <p className="text-gray-600 dark:text-gray-300 mb-4">
              This extension helps you track and attribute conversions from your Facebook and YouTube ad campaigns directly in GoHighLevel.
            </p>
            
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border-l-4 border-blue-500 mb-6">
              <p className="text-blue-800 dark:text-blue-300 font-medium">
                To get started, you'll need to connect your GoHighLevel account using a Private Integration token.
              </p>
            </div>
            
            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={onCancel}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => setStep('token')}
                className="btn-primary"
              >
                Continue
              </button>
            </div>
          </div>
        )}
        
        {step === 'token' && (
          <div className="p-6">
            <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Connect Your Account</h3>
            
            <form onSubmit={handleSubmit}>
              <div className="mb-6">
                <div className="mb-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border-l-4 border-blue-500">
                  <p className="text-blue-800 dark:text-blue-300 font-medium text-sm">
                    You can find your Private Integration token in your GoHighLevel account under:<br />
                    <span className="font-bold">Settings &gt; API Access &gt; Private Integrations</span>
                  </p>
                </div>
                
                {error && (
                  <div className="bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 text-red-700 dark:text-red-300 p-4 rounded-lg mb-4">
                    <div className="flex">
                      <div className="flex-shrink-0">
                        <svg className="h-5 w-5 text-red-500" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div className="ml-3">
                        <p className="text-sm">{error}</p>
                      </div>
                    </div>
                  </div>
                )}
                
                <label htmlFor="token" className="block text-gray-700 dark:text-gray-300 mb-2 font-medium">
                  Private Integration Token
                </label>
                <input
                  id="token"
                  type="password"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="input-field"
                  placeholder="Enter your private integration token"
                  disabled={isValidating}
                />
                
                <p className="text-gray-500 dark:text-gray-400 text-sm mt-2">
                  Your token should start with 'pit-' followed by a string of characters.
                </p>
              </div>
              
              <div className="flex justify-between space-x-3">
                <button
                  type="button"
                  onClick={() => setStep('info')}
                  className="btn-secondary"
                  disabled={isValidating}
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={isValidating}
                >
                  {isValidating ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Validating...
                    </>
                  ) : (
                    'Connect Account'
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
        
        {step === 'validation' && (
          <div className="p-6">
            <div className="flex items-center justify-center my-6">
              {isValidating ? (
                <div className="w-20 h-20 flex items-center justify-center">
                  <svg className="animate-spin h-16 w-16 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                </div>
              ) : success ? (
                <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                  <svg className="w-12 h-12 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              ) : (
                <div className="w-20 h-20 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center">
                  <svg className="w-12 h-12 text-yellow-600 dark:text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
              )}
            </div>
            
            <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-4 text-center">
              {isValidating ? 'Validating Token...' : success ? 'Connection Successful' : 'Connection Status'}
            </h3>
            
            {isValidating && (
              <p className="text-gray-600 dark:text-gray-300 mb-4 text-center">
                Please wait while we validate your GoHighLevel integration token...
              </p>
            )}
            
            {success && (
              <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4 border-l-4 border-green-500 mb-6">
                <p className="text-green-800 dark:text-green-300 font-medium">
                  {success}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};