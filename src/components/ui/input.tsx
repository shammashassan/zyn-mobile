import { cn } from '@/lib/utils';
import { TextInput } from 'react-native';
function Input({ className, style, placeholderTextColor, ...props }: React.ComponentProps<typeof TextInput> & React.RefAttributes<TextInput>) {
  return (
    <TextInput
      numberOfLines={props.multiline ? props.numberOfLines : 1}
      style={props.multiline ? [{ textAlignVertical: 'top' }, style] : style}
      placeholderTextColor={placeholderTextColor}
      className={cn( 'rounded-input border px-3 text-base leading-5 border-border bg-card text-foreground placeholder:text-muted-foreground flex w-full min-w-0 flex-row items-center shadow-sm shadow-black/5', !props.multiline && 'h-11 py-1', props.multiline && 'py-2.5', props.editable === false && 'opacity-50', className )}
      {...props}
    />
  );
}

export { Input };
