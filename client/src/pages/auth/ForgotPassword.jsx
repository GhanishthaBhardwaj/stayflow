import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { forgotPassword } from '../../api/auth';
import { getErrorMessage } from '../../api/client';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

export default function ForgotPassword() {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm();

  const onSubmit = async ({ email }) => {
    setLoading(true);
    try {
      const res = await forgotPassword(email);
      toast.success(res.data.message);
      setSent(true);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <h1 className="serif text-4xl leading-[1.12]">Forgot password</h1>
      <p className="text-mut mt-2 mb-[30px]">
        Remembered it? <Link to="/login" className="link text-[15px]">Log in</Link>
      </p>
      <Input label="Email" type="email" error={errors.email?.message} {...register('email', { required: 'Email is required' })} />
      <Button type="submit" loading={loading} className="w-full mt-7 min-h-[52px]">
        {sent ? 'Send again' : 'Send reset link'}
      </Button>
    </form>
  );
}
