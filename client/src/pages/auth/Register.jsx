import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../api/client';
import { homePathFor } from '../../routes/paths';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

const roles = [
  { value: 'traveller', title: 'Travel', text: 'Plan and book trips' },
  { value: 'provider', title: 'Host', text: 'List stays and tours' },
];

export default function Register() {
  const { register: signup } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, watch, formState: { errors } } = useForm({ defaultValues: { role: 'traveller' } });
  const role = watch('role');
  const passwordOk = (watch('password') || '').length >= 8;

  const onSubmit = async (values) => {
    setLoading(true);
    try {
      const user = await signup(values);
      toast.success('Account created. Check your email for the code');
      navigate('/verify-email', { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <h1 className="serif text-4xl leading-[1.12]">Create your account</h1>
      <p className="text-mut mt-2 mb-[30px]">
        Already have one? <Link to="/login" className="link text-[15px]">Log in</Link>
      </p>
      <p className="text-[13px] font-semibold mb-2.5">I want to</p>
      <div className="flex gap-3 mb-[26px]">
        {roles.map((r) => (
          <label key={r.value} className={`card flex-1 p-4 cursor-pointer ${role === r.value ? 'border-[1.5px] !border-ink' : ''}`}>
            <input type="radio" value={r.value} className="accent-ink" {...register('role')} /> <b>{r.title}</b>
            <div className="text-[13px] text-mut mt-0.5">{r.text}</div>
          </label>
        ))}
      </div>
      <div className="grid gap-4">
        <Input label="Full name" error={errors.name?.message} {...register('name', { required: 'Name is required', minLength: { value: 2, message: 'Name must be at least 2 characters' } })} />
        <Input label="Email" type="email" error={errors.email?.message} {...register('email', { required: 'Email is required' })} />
        <Input
          label="Password"
          type="password"
          hint={passwordOk ? 'At least 8 characters ✓' : undefined}
          error={errors.password?.message}
          {...register('password', { required: 'Password is required', minLength: { value: 8, message: 'Password must be at least 8 characters' } })}
        />
      </div>
      <Button type="submit" loading={loading} className="w-full mt-7 min-h-[52px]">Create account</Button>
      <p className="text-[13px] text-mut text-center mt-[18px]">By continuing you agree to the Terms and Privacy Policy.</p>
    </form>
  );
}
