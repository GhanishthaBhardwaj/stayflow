import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { resetPassword } from '../../api/auth';
import { getErrorMessage } from '../../api/client';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm();

  const onSubmit = async ({ password }) => {
    setLoading(true);
    try {
      await resetPassword(token, password);
      toast.success('Password reset. You can now log in');
      navigate('/login');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <h1 className="serif text-4xl leading-[1.12]">Reset password</h1>
      <p className="text-mut mt-2 mb-[30px]">
        Back to <Link to="/login" className="link text-[15px]">Log in</Link>
      </p>
      <Input
        label="New password"
        type="password"
        error={errors.password?.message}
        {...register('password', { required: 'Password is required', minLength: { value: 8, message: 'Password must be at least 8 characters' } })}
      />
      <Button type="submit" loading={loading} className="w-full mt-7 min-h-[52px]">Set new password</Button>
    </form>
  );
}
