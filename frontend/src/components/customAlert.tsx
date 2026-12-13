import React from 'react';
import ButtonElement from './button';

interface CustomAlertProps {
    message: string;
    link?: string;
    onClose: () => void;
    isVisible: boolean;
    isError?: boolean;
    actionLabel?: string;
    onAction?: () => void;
    actionPending?: boolean;
}

export const CustomAlert: React.FC<CustomAlertProps> = ({ message, link, onClose, isVisible, isError = true, actionLabel, onAction, actionPending }) => {
    if (!isVisible) return null;

    return (
        <div className="fixed inset-x-4 top-16 z-50 flex justify-end">

            <div className={`border ${isError ? 'border-red-400' : 'border-black'} theme-surface w-full max-w-sm p-6 rounded-lg shadow-xl`}>
                <h2 className="text-xl font-heading font-bold mb-4 text-text-primary"> {isError ? 'Oops!' : 'Success!'} </h2>
                <p role={isError ? "alert" : "status"} className={`mb-6 ${isError ? 'theme-alert-error' : 'text-text-primary'}`}>{message} {link && <a href={link} target="_blank" rel="noopener noreferrer" className="wrap-anywhere underline">{link}</a>}</p>
                <div className="flex flex-wrap items-center gap-2">
                    <ButtonElement size='submit' onClickfn={onClose} text="OK" variant="primary" disabled={actionPending} />
                    {actionLabel && onAction && (
                        <ButtonElement size='submit' onClickfn={onAction} text={actionLabel} variant="secondary" disabled={actionPending} />
                    )}
                </div>
                
            </div>
        </div>
    );
};
