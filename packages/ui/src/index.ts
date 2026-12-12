// Entrada WEB do @cinefolify/ui (desktop/Tauri, Vite).
// O mobile recebe src/native/index.ts pela condição "react-native" do package.json.

export * from './tokens';

export { Box } from './web/Box';
export { Text } from './web/Text';
export { Button } from './web/Button';
export { Input } from './web/Input';
export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from './web/Card';
export { Avatar, AvatarGroup } from './web/Avatar';
export { Badge } from './web/Badge';
export { Modal, ConfirmModal } from './web/Modal';
export { Sheet } from './web/Sheet';
export { Toast, ToastProvider, useToast, ToastContainer } from './web/Toast';

export { motion, animate, stagger, inView, scroll, useTransform, useMotionValue, useSpring, useScroll, useInView } from 'motion/react';
export type { HTMLMotionProps, MotionProps, Variants, Transition } from 'motion/react';
