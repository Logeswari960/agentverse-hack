import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Patient } from '../../types/patient';

const schema = z.object({
  firstName:   z.string().min(1, 'Required'),
  lastName:    z.string().min(1, 'Required'),
  dateOfBirth: z.string().min(1, 'Required'),
  gender:      z.enum(['MALE', 'FEMALE', 'OTHER']),
  email:       z.string().email('Invalid email').optional().or(z.literal('')),
  phone:       z.string().optional(),
  address:     z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  initial?: Patient;
  onSubmit: (data: FormValues) => Promise<void>;
  onCancel: () => void;
}

export default function PatientForm({ initial, onSubmit, onCancel }: Props) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: initial
      ? { ...initial, dateOfBirth: initial.dateOfBirth.slice(0, 10), email: initial.email ?? '' }
      : { gender: 'MALE' },
  });

  const field = 'block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500';

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">First Name</label>
          <input {...register('firstName')} className={field} />
          {errors.firstName && <p className="text-red-500 text-xs mt-1">{errors.firstName.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Last Name</label>
          <input {...register('lastName')} className={field} />
          {errors.lastName && <p className="text-red-500 text-xs mt-1">{errors.lastName.message}</p>}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">Date of Birth</label>
          <input type="date" {...register('dateOfBirth')} className={field} />
          {errors.dateOfBirth && <p className="text-red-500 text-xs mt-1">{errors.dateOfBirth.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Gender</label>
          <select {...register('gender')} className={field}>
            <option value="MALE">Male</option>
            <option value="FEMALE">Female</option>
            <option value="OTHER">Other</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Email</label>
        <input type="email" {...register('email')} className={field} />
        {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">Phone</label>
          <input {...register('phone')} className={field} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Address</label>
          <input {...register('address')} className={field} />
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onCancel}
          className="px-4 py-2 text-sm rounded-md border border-gray-300 hover:bg-gray-50">
          Cancel
        </button>
        <button type="submit" disabled={isSubmitting}
          className="px-4 py-2 text-sm rounded-md bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-50">
          {isSubmitting ? 'Saving…' : initial ? 'Update Patient' : 'Add Patient'}
        </button>
      </div>
    </form>
  );
}
