import { DocSectionText } from '@/components/doc/common/docsectiontext';

export const Wireframe = (props) => {
    return (
        <>
            <DocSectionText {...props} />
            <div role="checkbox">
                <img className="w-full" src="https://primefaces.org/cdn/primereact/images/pt/splitter.jpg" alt="splitter" />
            </div>
        </>
    );
};
