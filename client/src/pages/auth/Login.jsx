import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../api/client';
import { homePathFor } from '../../routes/paths';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm();

  const onSubmit = async (values) => {
    setLoading(true);
    try {
      const user = await login(values);
      toast.success('Welcome back');
      navigate(location.state?.from?.pathname || homePathFor(user.role), { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <h1 className="serif text-4xl leading-[1.12]">Log in</h1>
      <p className="text-mut mt-2 mb-[30px]">
        New to StayFlow? <Link to="/register" className="link text-[15px]">Create an account</Link>
      </p>
      <div className="grid gap-4">
        <Input label="Email" type="email" error={errors.email?.message} {...register('email', { required: 'Email is required' })} />
        <Input label="Password" type="password" error={errors.password?.message} {...register('password', { required: 'Password is required' })} />
      </div>
      <Link to="/forgot-password" className="tap block text-[13px] text-mut mt-1 hover:text-ink">Forgot password?</Link>
      <Button type="submit" loading={loading} className="w-full mt-7 min-h-[52px]">Log in</Button>
    </form>
  );
}
