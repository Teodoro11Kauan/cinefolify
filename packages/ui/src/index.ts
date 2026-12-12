// UI Package - Main Exports

// Tokens
export * from './tokens';

// Components - Primitives (Web)
export { Box } from './components/primitives/Box';
export { Text } from './components/primitives/Text';
export { Button } from './components/primitives/Button';

// Components - Primitives (Native)
export { Box as BoxNative } from './components/primitives/Box.native';
export { Text as TextNative } from './components/primitives/Text.native';

// Components - Forms
export { Input } from './components/forms/Input';
export { Select } from './components/forms/Select';
export { MarkdownEditor } from './components/forms/MarkdownEditor';

// Components - Data Display
export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from './components/data-display/Card';
export { Avatar, AvatarGroup } from './components/data-display/Avatar';
export { Badge } from './components/data-display/Badge';
export { RatingStars } from './components/data-display/RatingStars';
export { TldrawCanvas } from './components/data-display/TldrawCanvas';

// Components - Feedback (Web)
export { Modal, ConfirmModal } from './components/feedback/Modal';
export { Sheet } from './components/feedback/Sheet';
export { Toast, ToastProvider, useToast, ToastContainer } from './components/feedback/Toast';

// Components - Feedback (Native)
export { Modal as ModalNative, ActionSheet } from './components/feedback/Modal.native';

export { Skeleton, SkeletonText, SkeletonAvatar, SkeletonCard, SkeletonListItem } from './components/feedback/Skeleton';
export { ReviewModal, type ReviewFormData, type RatingCriterion } from './components/feedback/ReviewModal';
export { TheoryModal, type TheoryFormData } from './components/feedback/TheoryModal';

// Motion utilities
export { motion, animate, stagger, inView, scroll, useTransform, useMotionValue, useSpring, useScroll, useInView } from 'motion/react';
export type { HTMLMotionProps, MotionProps, Variants, Transition } from 'motion/react';