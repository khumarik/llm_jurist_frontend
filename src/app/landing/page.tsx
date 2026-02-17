import Greeting from "@/components/landing/greeting/Greeting";
import Contacts from "@/components/landing/contacts/Contacts";

const LandingPage = () => {
    return (
        <div className="flex flex-col gap-[26vw] md:gap-[15vw]" style={{overflowY: 'hidden'}}>
            <div className='mt-[20vw] md:mt-[8vw]'>
                <Greeting />
            </div>
            <div className={'mb-[15vw] md:mb-[8vw]'}>
                <Contacts />
            </div>
        </div>
    )
}

export default LandingPage;