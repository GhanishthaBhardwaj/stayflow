import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import useTitle from '../../hooks/useTitle';
import { resendOtp, verifyEmail } from '../../api/auth';
import { getErrorMessage } from '../../api/client';
import { homePathFor } from '../../routes/paths';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

export default function VerifyEmail() {
  useTitle('Verify your email');
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [wait, setWait] = useState(60);

  useEffect(() => {
    if (wait <= 0) return undefined;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  if (user.emailVerified) return <Navigate to={homePathFor(user.role)} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await verifyEmail(otp);
      setUser(res.data.data.user);
      toast.success('Email verified');
      navigate(homePathFor(user.role), { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    try {
      await resendOtp();
      toast.success('A new code has been sent');
      setWait(60);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <h1 className="serif text-4xl leading-[1.12]">Verify your email</h1>
      <p className="text-mut mt-2 mb-[30px]">We sent a 6 digit code to {user.email}. It expires in 10 minutes.</p>
      <Input label="Verification code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} error={error} />
      <Button type="submit" className="w-full mt-6" loading={loading} disabled={otp.length !== 6}>Verify</Button>
      <div className="flex justify-between items-center mt-5 text-sm">
        <button type="button" onClick={resend} disabled={wait > 0} className="bg-transparent border-0 underline py-2 disabled:no-underline disabled:text-mut">
          {wait > 0 ? `Resend code in ${wait}s` : 'Resend code'}
        </button>
        <button type="button" onClick={() => navigate(homePathFor(user.role))} className="bg-transparent border-0 text-mut py-2">Skip for now</button>
      </div>
    </form>
  );
}
