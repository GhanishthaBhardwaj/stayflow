let loading = null;

export const loadRazorpay = () => {
  if (window.Razorpay) return Promise.resolve(true);
  if (!loading) {
    loading = new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => {
        loading = null;
        resolve(false);
      };
      document.body.appendChild(script);
    });
  }
  return loading;
};
