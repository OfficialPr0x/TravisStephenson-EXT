// Add security utilities
export function sanitizeHTML(str: string): string {
  const temp = document.createElement('div');
  temp.textContent = str;
  return temp.innerHTML;
}

export function validateAttributionData(data: any): boolean {
  if (!data || typeof data !== 'object') return false;
  
  // Required fields
  const requiredFields = ['platform', 'timestamp', 'landingPage'];
  for (const field of requiredFields) {
    if (!(field in data)) return false;
  }
  
  // Type validation
  if (typeof data.timestamp !== 'number') return false;
  if (typeof data.platform !== 'string') return false;
  if (typeof data.landingPage !== 'string') return false;
  
  return true;
} 