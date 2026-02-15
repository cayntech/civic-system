const Footer = () => {
    return (
        <div className="dark:text-white-dark p-6 pt-0 mt-auto text-center ltr:sm:text-left rtl:sm:text-right">
            <div className="mb-4 text-xs opacity-70 leading-relaxed max-w-4xl">
                “This system was developed with the financial support of the{' '}
                <a href="https://electioncivictechfund.africtivistes.com/en" target="_blank" rel="noopener noreferrer" className="text-primary underline">
                    Election Civic Tech Fund
                </a>{' '}
                of{' '}
                <a href="https://africtivistes.com/en/home/" target="_blank" rel="noopener noreferrer" className="text-primary underline">
                    AfricTivistes
                </a>
                . Its contents are the sole responsibility of <strong>Hopeline Foundation</strong> and do not necessarily reflect the views of AfricTivistes. This Fund is carried out within the{' '}
                <a href="https://ahead.africa/en/" target="_blank" rel="noopener noreferrer" className="text-primary underline">
                    AHEAD Africa
                </a>{' '}
                and{' '}
                <a href="https://africtivistes.org/en/digitalise-youth/" target="_blank" rel="noopener noreferrer" className="text-primary underline">
                    Digitalise Youth
                </a>{' '}
                projects.”
            </div>
            <div>© {new Date().getFullYear()}. Hopeline Foundation All rights reserved.</div>
        </div>
    );
};


export default Footer;

