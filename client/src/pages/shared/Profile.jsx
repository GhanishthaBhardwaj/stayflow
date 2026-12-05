import { useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { updateProfile, changePassword } from '../../api/users';
import { getErrorMessage } from '../../api/client';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

function DetailsForm() {
  const { user, setUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, control, formState: { errors } } = useForm({
    defaultValues: {
      name: user.name,
      phone: user.phone || '',
      avatarUrl: user.avatarUrl || '',
      savedTravellers: user.savedTravellers || [],
    },
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'savedTravellers' });

  const onSubmit = async (values) => {
    setLoading(true);
    try {
      const body = {
        ...values,
        savedTravellers: values.savedTravellers.map((t) => ({
          name: t.name,
          relation: t.relation || undefined,
          age: t.age === '' || t.age == null ? undefined : Number(t.age),
        })),
      };
      const res = await updateProfile(body);
      setUser(res.data.data.user);
      toast.success('Profile updated');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="card p-6 grid gap-4">
      <h2 className="serif text-[22px]">Your details</h2>
      <Input label="Full name" error={errors.name?.message} {...register('name', { required: 'Name is required' })} />
      <Input label="Email" value={user.email} disabled readOnly />
      <Input label="Phone" {...register('phone')} />
      <Input label="Avatar URL" {...register('avatarUrl')} />

      {user.role === 'traveller' && (
        <div className="grid gap-3 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="serif text-lg">Saved travellers</h3>
            <Button type="button" variant="outline" small onClick={() => append({ name: '', age: '', relation: '' })}>Add traveller</Button>
          </div>
          {fields.map((field, i) => (
            <div key={field.id} className="grid gap-3 grid-cols-[2fr_1fr] min-[560px]:grid-cols-[2fr_1fr_1.4fr_auto] items-end">
              <Input label="Name" {...register(`savedTravellers.${i}.name`, { required: true })} />
              <Input label="Age" type="number" min="0" {...register(`savedTravellers.${i}.age`)} />
              <Input label="Relation" {...register(`savedTravellers.${i}.relation`)} />
              <Button type="button" variant="outline" small onClick={() => remove(i)}>Remove</Button>
            </div>
          ))}
        </div>
      )}

      <div><Button type="submit" loading={loading}>Save changes</Button></div>
    </form>
  );
}

function PasswordForm() {
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const onSubmit = async (values) => {
    setLoading(true);
    try {
      await changePassword(values);
      toast.success('Password changed');
      reset();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="card p-6 grid gap-4 self-start">
      <h2 className="serif text-[22px]">Change password</h2>
      <Input label="Current password" type="password" error={errors.currentPassword?.message} {...register('currentPassword', { required: 'Current password is required' })} />
      <Input
        label="New password"
        type="password"
        error={errors.newPassword?.message}
        {...register('newPassword', { required: 'New password is required', minLength: { value: 8, message: 'Password must be at least 8 characters' } })}
      />
      <div><Button type="submit" loading={loading}>Change password</Button></div>
    </form>
  );
}

export default function Profile() {
  return (
    <div>
      <p className="eyebrow">Settings</p>
      <h1 className="serif text-[34px] leading-[1.15] mt-1.5 mb-8">Profile</h1>
      <div className="grid gap-6 min-[1100px]:grid-cols-2 items-start">
        <DetailsForm />
        <PasswordForm />
      </div>
    </div>
  );
}
