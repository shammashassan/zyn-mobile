import { cn } from '@/lib/utils';
import { Platform, TextInput } from 'react-native';
import { useColorScheme } from 'nativewind';

function Input({ className, style, placeholderTextColor, ...props }: React.ComponentProps<typeof TextInput> & React.RefAttributes<TextInput>) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  return (
    <TextInput
      style={props.multiline ? [{ textAlignVertical: 'top' }, style] : style}
      placeholderTextColor={placeholderTextColor ?? (isDark ? '#94a3b8' : '#94a3b8')}
      className={cn(
        'rounded-input border px-3 text-base leading-5 border-border dark:border-border-dark bg-white dark:bg-surface-dark text-neutral-900 dark:text-neutral-50 flex w-full min-w-0 flex-row items-center shadow-sm shadow-black/5',
        !props.multiline && 'h-11 py-1',
        props.multiline && 'py-2.5',
        props.editable === false && 'opacity-50',
        className
      )}
      {...props}
    />
  );
}

export { Input };